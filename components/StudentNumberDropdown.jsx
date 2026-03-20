import { useState, useRef, Fragment, useEffect } from "react";
import { Listbox } from "@headlessui/react";
import { createPortal } from "react-dom";

const OPTION_HEIGHT = 44;
const MAX_HEIGHT = 220;

// colors (matching your system)
const BG_LIGHTEST = "#e6f7ff";
const BG_HOVER = "#b8e7ff";

export default function StudentNumberDropdown({
  value = 1,
  onChange,
  placeholder = "1 student",
}) {
  const options = Array.from({ length: 5 }, (_, i) => {
    const num = i + 1;
    return {
      value: num,
      label: `${num} ${num === 1 ? "student" : "students"}`,
    };
  });

  const buttonRef = useRef(null);
  const wrapperRef = useRef(null);
  const [portalContainer, setPortalContainer] = useState(null);

  useEffect(() => {
    setPortalContainer(document.body);
  }, []);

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
    justifyContent: "space-between",
    cursor: "pointer",
  };

  const selectedOption = options.find((opt) => opt.value === value);

  return (
    <div
      ref={wrapperRef}
      style={{
        position: "relative",
        width: "100%",
        backgroundColor: "white",
        borderRadius: "12px",
      }}
    >
      <Listbox value={value} onChange={onChange} as={Fragment}>
        {({ open }) => (
          <>
            {/* BUTTON */}
            <Listbox.Button ref={buttonRef} style={inputBase}>
              <span
                style={{
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {selectedOption ? selectedOption.label : placeholder}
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

            {/* OPTIONS (OPEN UPWARD) */}
            {open &&
              portalContainer &&
              buttonRef.current &&
              wrapperRef.current &&
              createPortal(
                (() => {
                  const totalHeight = options.length * OPTION_HEIGHT;
                  const dropdownHeight = Math.min(totalHeight, MAX_HEIGHT);

                  const top =
                    buttonRef.current.getBoundingClientRect().top +
                    window.scrollY -
                    dropdownHeight;

                  return (
                    <Listbox.Options
                      style={{
                        position: "absolute",
                        top,
                        left:
                          wrapperRef.current.getBoundingClientRect().left +
                          window.scrollX,
                        width: wrapperRef.current.offsetWidth,
                        height: dropdownHeight,
                        background: BG_LIGHTEST,
                        border: "1px solid #cbd5e1",
                        borderRadius: "10px 10px 0 0", // 👈 TOP rounded
                        overflow: "hidden",
                        zIndex: 1000,
                        boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
                        display: "flex",
                        flexDirection: "column",
                      }}
                    >
                      <div
                        style={{
                          flex: 1,
                          overflowY:
                            totalHeight > MAX_HEIGHT ? "auto" : "hidden",
                        }}
                      >
                        {options.map((opt) => (
                          <Listbox.Option key={opt.value} value={opt.value}>
                            {({ active, selected }) => (
                              <div
                                style={{
                                  padding: "12px 16px",
                                  background: active
                                    ? BG_HOVER
                                    : BG_LIGHTEST,
                                  cursor: "pointer",
                                  fontSize: "16px",
                                  fontWeight: selected ? 600 : 400,
                                  color: "#0b5394",
                                }}
                              >
                                {opt.label}
                              </div>
                            )}
                          </Listbox.Option>
                        ))}
                      </div>
                    </Listbox.Options>
                  );
                })(),
                portalContainer
              )}
          </>
        )}
      </Listbox>
    </div>
  );
}