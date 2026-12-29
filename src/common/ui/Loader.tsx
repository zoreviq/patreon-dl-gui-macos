import { createRoot } from "react-dom/client";
import App from "../../main/ui/App";
import ModalWrapper from "../../main/ui/modals/ModalWrapper";
import ServerConsoleApp from "../../server-console/ui/ServerConsoleApp";
import { LanguageProvider } from "./contexts/LanguageProvider";

export function loadMainUI() {
  const root = createRoot(document.body);
  root.render(
    <LanguageProvider>
      <App />
    </LanguageProvider>
  );
}

export function loadModalWrapper() {
  const root = createRoot(document.body);
  root.render(
    <LanguageProvider>
      <ModalWrapper />
    </LanguageProvider>
  );
}

export function loadServerConsoleUI() {
  const root = createRoot(document.body);
  root.render(
    <LanguageProvider>
      <ServerConsoleApp />
    </LanguageProvider>
  );
}
