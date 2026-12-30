import { useEffect, useId, useRef, useState } from "react";
import "./menu.css";

// A button that opens a small list of links. Works with touch and keyboard, not only on hover.
const Menu = ({ label, ariaLabel, className = "", children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const root = useRef(null);
  const button = useRef(null);
  const panelId = useId();

  useEffect(() => {
    if (!isOpen) return undefined;
    const onPointerDown = (event) => {
      if (!root.current.contains(event.target)) setIsOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      button.current.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={root} className={`menu ${className}`}>
      <button
        ref={button}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((open) => !open)}
      >
        {label}
      </button>
      {isOpen && (
        <div id={panelId} className="menu-panel" onClick={() => setIsOpen(false)}>
          {children}
        </div>
      )}
    </div>
  );
};

export default Menu;
