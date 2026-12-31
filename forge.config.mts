import path from 'path';
import { fileURLToPath } from 'url';
import type { ForgeConfig } from '@electron-forge/shared-types';
import { MakerWix } from '@electron-forge/maker-wix';
import { MakerZIP } from '@electron-forge/maker-zip';
import { MakerDeb } from '@electron-forge/maker-deb';
import { MakerDMG } from '@electron-forge/maker-dmg';
import { MakerRpm, MakerRpmConfig } from '@electron-forge/maker-rpm';
import { AutoUnpackNativesPlugin } from '@electron-forge/plugin-auto-unpack-natives';
import { VitePlugin } from '@electron-forge/plugin-vite';
import { FusesPlugin } from '@electron-forge/plugin-fuses';
import { FuseV1Options, FuseVersion } from '@electron/fuses';
import fs from 'fs';
import { execSync } from 'child_process';
import packageJSON from './package.json' assert { type: 'json' };

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isMakePhase = process.env.FORGE_PHASE === 'make';
const isPackagePhase = process.env.FORGE_PHASE === 'package';

const extraResources = [
  path.join(__dirname, 'resources_out/bin'),
  path.join(__dirname, 'LICENSE'),
  path.join(__dirname, 'NOTICE'),
  path.join(__dirname, 'THIRD_PARTY_LICENSES.md'),
  path.join(__dirname, 'licenses'),
  ...(process.platform === 'linux'
    ? [
        path.join(
          __dirname,
          'src/resources/packaging/patreon-dl-gui-server-console.desktop'
        )
      ]
    : [])
];

const config: ForgeConfig = {
  packagerConfig: {
    asar: true,
    appBundleId: 'com.patreondlgui.macos',
    appCategoryType: 'public.app-category.utilities',
    ...(process.platform === 'darwin'
      ? { icon: path.join(__dirname, 'assets/icon') }
      : {}),
    extraResource: extraResources,
  },
  rebuildConfig: {},
  makers: [
    new MakerWix({
      icon: path.join(__dirname, 'assets/electron.ico'),
      shortcutFolderName: packageJSON.productName,
      beforeCreate: async (msiCreator) => {
        // Load custom Wix XML template which:
        // 1. Removes "(Machine - MSI)" from the product name
        // 2. Removes "(Machine)" from the visible product name
        // 3. Adds a shortcut for the server console
        msiCreator.wixTemplate = fs.readFileSync(path.join(__dirname, 'misc/custom-wix.xml'), 'utf8');
      }
    }),
    new MakerZIP({}, ['darwin']),
    new MakerDMG(
      {
        format: 'ULFO',
        icon: path.join(__dirname, 'assets/icon.icns')
      },
      ['darwin']
    ),
    new MakerRpm({
      options: {
        /**
         * Note: we override maker-rpm package with latest version, and set 
         * `specTemplate` to point to our custom spec file. The custom spec
         * disables stripping of the patreon-dl-embed binary, which would otherwise 
         * throw "Pkg: Error reading from file" when executed.
         */
        specTemplate: path.join(__dirname, '/misc/rpm-spec.ejs'),
        scripts: {
          post: path.join(__dirname, 'src/resources/packaging/rpm/postinstall.sh'),
          postun: path.join(__dirname, 'src/resources/packaging/rpm/postuninstall.sh')
        }
      } as MakerRpmConfig['options']
    }),
    new MakerDeb({
      options: {
        scripts: {
          postinst: path.join(__dirname, 'src/resources/packaging/deb/postinst'),
          postrm: path.join(__dirname, 'src/resources/packaging/deb/postrm')
        }
      }
    })
  ],
  plugins: [
    ...(isMakePhase || isPackagePhase ? [
      new AutoUnpackNativesPlugin({}),
      new FusesPlugin({
        version: FuseVersion.V1,
        [FuseV1Options.RunAsNode]: false,
        [FuseV1Options.EnableCookieEncryption]: true,
        [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
        [FuseV1Options.EnableNodeCliInspectArguments]: false,
        [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
        [FuseV1Options.OnlyLoadAppFromAsar]: true,
      })
    ] : []),
    new VitePlugin({
      build: [
        {
          entry: 'src/index.ts',
          config: 'vite.main.config.ts',
          target: "main"
        },
        {
          entry: 'src/main/views/editor/editor-view-preload.ts',
          config: 'vite.preload.config.ts',
          target: "preload"
        },
        {
          entry: 'src/main/views/modal/modal-view-preload.ts',
          config: 'vite.preload.config.ts',
          target: "preload"
        },
        {
          entry: 'src/server-console/server-console-preload.ts',
          config: 'vite.preload.config.ts',
          target: "preload"
        }
      ],
      renderer: [
        {
          name: "editor_view",
          config: 'vite.renderer.config.ts'
        },
        {
          name: "modal_view",
          config: 'vite.renderer.config.ts'
        },
        {
          name: "server_console",
          config: "vite.renderer.config.ts"
        }
      ]
    })
  ],
  hooks: {
    async postPackage(_config, packageResult) {
      const electronPkg = JSON.parse(
        fs.readFileSync(
          path.join(__dirname, 'node_modules/electron/package.json'),
          'utf8'
        )
      ) as { version: string };
      const electronVersion = electronPkg.version;
      const targetArch = packageResult.arch;

      for (const outputPath of packageResult.outputPaths) {
        // Write a minimal package.json to install externalized modules.
        // Vite generates CJS code for these modules so they cannot be bundled.
        // On macOS, resources live inside <AppName>.app/Contents/Resources.
        let appDir = path.join(outputPath, 'resources');
        if (packageResult.platform === 'darwin') {
          const appBundle = fs
            .readdirSync(outputPath)
            .find((entry) => entry.endsWith('.app'));
          if (!appBundle) {
            throw new Error(`No .app bundle found in ${outputPath}`);
          }
          appDir = path.join(outputPath, appBundle, 'Contents', 'Resources');
        }
        if (!fs.existsSync(appDir)) {
          fs.mkdirSync(appDir, { recursive: true });
        }
        const runtimeDepsDir = path.join(__dirname, 'misc/runtime-deps');
        const runtimePkgPath = path.join(runtimeDepsDir, 'package.json');
        const runtimeLockPath = path.join(runtimeDepsDir, 'package-lock.json');
        const runtimePkg = JSON.parse(
          fs.readFileSync(runtimePkgPath, 'utf8')
        ) as { dependencies: Record<string, string> };
        const undiciVersion = (
          JSON.parse(
            fs.readFileSync(
              path.join(__dirname, 'node_modules/undici/package.json'),
              'utf8'
            )
          ) as { version: string }
        ).version;
        const patreonDlVersion = (
          JSON.parse(
            fs.readFileSync(
              path.join(__dirname, 'node_modules/patreon-dl/package.json'),
              'utf8'
            )
          ) as { version: string }
        ).version;
        if (
          runtimePkg.dependencies['undici'] !== undiciVersion ||
          runtimePkg.dependencies['patreon-dl'] !== patreonDlVersion
        ) {
          throw new Error(
            `misc/runtime-deps/package.json is out of sync with root node_modules ` +
              `(expected undici=${undiciVersion}, patreon-dl=${patreonDlVersion}). ` +
              `Update misc/runtime-deps/package.json and regenerate misc/runtime-deps/package-lock.json.`
          );
        }
        fs.copyFileSync(runtimePkgPath, path.join(appDir, 'package.json'));
        fs.copyFileSync(runtimeLockPath, path.join(appDir, 'package-lock.json'));
        execSync('npm ci --omit=dev', { cwd: appDir, stdio: 'inherit' });
        // Rebuild better-sqlite3 against the exact packaged Electron ABI & arch
        const electronRebuildBin = path.join(
          __dirname,
          'node_modules/.bin/electron-rebuild'
        );
        execSync(
          `"${electronRebuildBin}" --version ${electronVersion} --arch ${targetArch} --module-dir "${appDir}" --only better-sqlite3`,
          { cwd: __dirname, stdio: 'inherit' }
        );
        fs.rmSync(path.join(appDir, 'package-lock.json'), { force: true });
        // Ensure helper binary stays executable on POSIX platforms
        const embedBin = path.join(appDir, 'bin', 'patreon-dl-embed');
        if (fs.existsSync(embedBin)) {
          fs.chmodSync(embedBin, 0o755);
        }
      }
    },
    async postMake(config, makeResults) {
      const hasWixMaker = config.makers.some(
        (maker) => maker instanceof MakerWix
      );
      if (!hasWixMaker) {
        return;
      }
      // Find the Wix output artifact and add version / arch to its filename
      for (const result of makeResults) {
        const artifacts = result.artifacts.filter(
          artifact => path.extname(artifact) === '.msi'
        );
        for (const artifact of artifacts) {
          const { dir, name, ext } = path.parse(artifact);
          const newName = path.join(
            dir,
            `${name}-${packageJSON.version}_${result.arch} Setup${ext}`
          );
          fs.renameSync(artifact, newName);
          console.info(
            `Renamed artifact: ${path.basename(artifact)} -> ${path.basename(newName)}`
          );
        }
      }
    }
  }
};

// Drop makers that cannot run on the current host so `npm run make` works on every OS.
config.makers = config.makers.filter((maker) => {
  if (maker instanceof MakerWix) {
    return process.platform === 'win32';
  }
  if (maker instanceof MakerDeb || maker instanceof MakerRpm) {
    return process.platform === 'linux';
  }
  if (maker instanceof MakerZIP || maker instanceof MakerDMG) {
    return process.platform === 'darwin';
  }
  return true;
});

export default config;
