import { useState, useRef, Fragment } from "react";
import { Listbox } from "@headlessui/react";
import { createPortal } from "react-dom";

export default function QuantityDropdown({
  value,
  onChange,
  placeholder = "Select quantity",
}) {
  // 1–10 options with labels
  const options = Array.from({ length: 10 }, (_, i) => {
    const num = i + 1;
    return {
      value: num,
      label: `${num} ${num === 1 ? "lesson" : "lessons"}`,
    };
  });

  const buttonRef = useRef(null);
  const wrapperRef = useRef(null);
  const [portalContainer] = useState(
    typeof document !== "undefined" ? document.body : null
  );

  const truncateMobile = (text, maxLength = 25) => {
    if (typeof window !== "undefined" && window.innerWidth <= 768) {
      return text.length > maxLength ? text.slice(0, maxLength) + "…" : text;
    }
    return text;
  };

  const inputBase = {
    width: "100%",
    padding: "12px 16px",
    fontSize: "16px",
    fontFamily: "Montserrat, sans-serif",
    outline: "none",
    boxSizing: "border-box",
    color: "#0b5394",
    background: "white",
    border: "none",
    height: "48px",
    display: "flex",
    alignItems: "center",
    minWidth: 0,
  };

  const BG_LIGHTEST = "#e6f7ff";
  const BG_LIGHT = "#d0f0ff";
  const BG_HOVER = "#b8e7ff";
  const TEXT_DARK = "#0b5394";

  // find selected label
  const selectedOption = options.find((opt) => opt.value === value);

  return (
    <div
      ref={wrapperRef}
      style={{ position: "relative", width: "100%", minWidth: 0 }}
    >
      <Listbox value={value} onChange={onChange} as={Fragment}>
        {({ open }) => (
          <>
            {/* BUTTON */}
            <Listbox.Button
              ref={buttonRef}
              style={{
                ...inputBase,
                justifyContent: "space-between",
                cursor: "pointer",
                borderRadius: "0 0 12px 12px",
                lineHeight: 1.4,
                overflow: "hidden",
              }}
            >
              <span
                style={{
                  overflow: "hidden",
                  whiteSpace: "nowrap",
                  textOverflow: "ellipsis",
                  display: "inline-block",
                  maxWidth: "calc(100% - 32px)",
                }}
              >
                {selectedOption
                  ? truncateMobile(selectedOption.label)
                  : placeholder}
              </span>

              <span
                style={{
                  display: "inline-block",
                  width: "24px",
                  height: "12px",
                  backgroundImage: 'url("/drop-down-arrow-4.svg")',
                  backgroundRepeat: "no-repeat",
                  backgroundSize: "contain",
                  marginLeft: 8,
                  flexShrink: 0,
                }}
              />
            </Listbox.Button>

            {/* OPTIONS */}
            {open &&
              portalContainer &&
              buttonRef.current &&
              wrapperRef.current &&
              createPortal(
                <Listbox.Options
                  style={{
                    position: "absolute",
                    top:
                      buttonRef.current.getBoundingClientRect().bottom +
                      window.scrollY,
                    left:
                      wrapperRef.current.getBoundingClientRect().left +
                      window.scrollX,
                    width: wrapperRef.current.offsetWidth,
                    maxHeight: 220,
                    overflowY: "auto",
                    background: BG_LIGHTEST,
                    border: "1px solid #cbd5e1",
                    borderRadius: "0 0 12px 12px",
                    boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
                    zIndex: 1000,
                  }}
                >
                  {options.map((opt) => (
                    <Listbox.Option key={opt.value} value={opt.value}>
                      {({ active, selected }) => (
                        <div
                          style={{
                            padding: "12px 16px",
                            background: active ? BG_HOVER : BG_LIGHTEST,
                            cursor: "pointer",
                            fontSize: "16px",
                            fontWeight: selected ? 600 : 400,
                            color: TEXT_DARK,
                            borderBottom: "1px solid #cbd5e1",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {opt.label}
                        </div>
                      )}
                    </Listbox.Option>
                  ))}
                </Listbox.Options>,
                portalContainer
              )}
          </>
        )}
      </Listbox>
    </div>
  );
}