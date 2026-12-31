import { useState } from "react";
import { Button, ButtonGroup, Dropdown } from "react-bootstrap";
import { Tooltip } from "react-tooltip";
import type { PlacesType } from "react-tooltip";
import "react-tooltip/dist/react-tooltip.css";
import _ from "lodash";

interface ToolbarButtonProps {
  icon: string;
  label?: string;
  className?: string;
  iconClassName?: string;
  onClick: () => void;
  tooltip?: string;
  shortcut?: string;
  variant?: string;
  badgeDot?: boolean;
  tooltipPlace?: PlacesType;
  useNativeTooltip?: boolean;
  split?: {
    label: string;
    onClick: () => void;
  }[];
  disabled?: boolean;
}

function ToolbarButton(props: ToolbarButtonProps) {
  const {
    icon,
    label,
    className,
    iconClassName,
    onClick,
    tooltip,
    shortcut,
    variant,
    badgeDot,
    tooltipPlace = "bottom",
    useNativeTooltip = false,
    split,
    disabled
  } = props;
  const [tooltipId] = useState(() => _.uniqueId("toolbar-tip-"));
  const showCustomTooltip = Boolean(tooltip && !useNativeTooltip);
  const baseClasses = "d-flex align-items-center";
  const positionClass = badgeDot ? "position-relative" : "";
  const button = (
    <Button
      id={showCustomTooltip ? tooltipId : undefined}
      size="sm"
      variant={variant}
      className={`${baseClasses} ${positionClass} ${className || ""}`}
      title={useNativeTooltip ? tooltip : undefined}
      onClick={onClick}
      aria-label={tooltip}
      disabled={disabled}
    >
      <span
        className={`material-symbols-outlined ${iconClassName || ""}`}
        style={{ lineHeight: "inherit" }}
      >
        {icon}
      </span>
      {label ?
        <span className="ms-2">{label}</span>
      : null}
      {badgeDot ?
        <span className="toolbar-badge-dot" aria-hidden="true" />
      : null}
    </Button>
  );

  const tooltipEl =
    showCustomTooltip ?
      <Tooltip
        id={`tt-${tooltipId}`}
        anchorSelect={`#${tooltipId}`}
        place={tooltipPlace}
        delayShow={150}
        delayHide={0}
        className="app-toolbar-tooltip"
        style={{ zIndex: 9999 }}
      >
        <span>{tooltip}</span>
        {shortcut ?
          <kbd className="app-tooltip-kbd">{shortcut}</kbd>
        : null}
      </Tooltip>
    : null;

  if (!split || split.length === 0) {
    return (
      <>
        {button}
        {tooltipEl}
      </>
    );
  }
  const dropdownItems = split.map(({ label, onClick }) => (
    <Dropdown.Item key={`${icon}-split-${label}`} href="#" onClick={onClick}>
      {label}
    </Dropdown.Item>
  ));

  return (
    <>
      <Dropdown as={ButtonGroup} className="mx-0">
        {button}
        <Dropdown.Toggle
          split
          size="sm"
          variant={variant}
          className={className}
          disabled={disabled}
        />
        <Dropdown.Menu>{dropdownItems}</Dropdown.Menu>
      </Dropdown>
      {tooltipEl}
    </>
  );
}

export default ToolbarButton;
