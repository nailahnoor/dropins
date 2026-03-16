// NameDropdown.jsx
import { useState, useEffect, useMemo, useRef, Fragment } from "react";
import { Listbox } from "@headlessui/react";
import { createPortal } from "react-dom";

export default function NameDropdown({ value, onChange, placeholder = "Select your name" }) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const buttonRef = useRef(null);
  const wrapperRef = useRef(null);
  const [portalContainer, setPortalContainer] = useState(null);

  useEffect(() => setPortalContainer(document.body), []);

  // Fetch student names from API
  useEffect(() => {
    async function fetchStudents() {
      try {
        const res = await fetch("/api/getAllNames");
        const data = await res.json();
        console.log("API response:", data);

        if (!data.students || !Array.isArray(data.students)) {
          console.error("No students returned from API");
          setStudents([]);
          return;
        }

        // Ensure each student is an object { name: '...' } and remove blanks
        const names = data.students
          .filter((name) => name && name.toLowerCase() !== "timestamp")
          .map((name) => ({ name }));

        setStudents(names);
      } catch (err) {
        console.error("Failed to fetch students", err);
        setStudents([]);
      } finally {
        setLoading(false);
      }
    }
    fetchStudents();
  }, []);

  const filtered = useMemo(() => {
    if (!search) return students; // show all if search empty
    const lower = search.toLowerCase();
    return students.filter((s) => s.name.toLowerCase().includes(lower));
  }, [search, students]);

  const truncateMobile = (text, maxLength = 25) => {
    if (typeof window !== "undefined" && window.innerWidth <= 768) {
      return text.length > maxLength ? text.slice(0, maxLength) + "…" : text;
    }
    return text;
  };

  const inputBase = {
    width: "100%",
    padding: "0 16px",
    fontSize: "16px",
    fontFamily: "Montserrat, sans-serif",
    outline: "none",
    boxSizing: "border-box",
    color: "#0b5394", // always dark blue like phone input
    background: "transparent",
    border: "none",
    height: "48px",
    display: "flex",
    alignItems: "center",
  };

  const BG_LIGHTEST = "#e6f7ff";
  const BG_LIGHT = "#d0f0ff";
  const BG_HOVER = "#b8e7ff";
  const TEXT_DARK = "#0b5394";

  if (loading) return <p>Loading students...</p>;
  if (!students.length) return <p>No students found.</p>;

  return (
    <div ref={wrapperRef} style={{ position: "relative", width: "100%" }}>
      <Listbox value={value} onChange={onChange} as={Fragment}>
        {({ open }) => (
          <>
            <Listbox.Button
              ref={buttonRef}
              style={{
                ...inputBase,
                justifyContent: "space-between",
                cursor: "pointer",
                borderRadius: "0 0 12px 12px",
                background: "white",
                lineHeight: 1.4,
                color: TEXT_DARK, // placeholder and selected text same color
              }}
            >
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  overflow: "hidden",
                  whiteSpace: "nowrap",
                  textOverflow: "ellipsis",
                  paddingRight: "8px",
                }}
              >
                {value
                  ? truncateMobile(
                      students.find(
                        (s) => s.name.toLowerCase() === value.toLowerCase()
                      )?.name ?? value
                    )
                  : placeholder}
              </div>
              <span
                style={{
                  display: "inline-block",
                  width: "24px",
                  height: "12px",
                  backgroundImage: 'url("/drop-down-arrow-4.svg")',
                  backgroundRepeat: "no-repeat",
                  backgroundSize: "contain",
                  flexShrink: 0,
                }}
              />
            </Listbox.Button>

            {open &&
              portalContainer &&
              buttonRef.current &&
              wrapperRef.current &&
              createPortal(
                <Listbox.Options
                  modal={false}
                  style={{
                    position: "absolute",
                    top: buttonRef.current.getBoundingClientRect().bottom + window.scrollY,
                    left: wrapperRef.current.getBoundingClientRect().left + window.scrollX,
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
                  {/* Search bar */}
                  <div
                    style={{
                      position: "sticky",
                      top: 0,
                      background: BG_LIGHT,
                      zIndex: 10,
                      borderBottom: "1px solid #cbd5e1",
                    }}
                  >
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search students..."
                      style={{
                        width: "100%",
                        padding: "12px 16px",
                        fontSize: "16px",
                        fontFamily: "Montserrat, sans-serif",
                        background: BG_LIGHT,
                        border: "none",
                        outline: "none",
                        color: TEXT_DARK, // same dark blue placeholder
                      }}
                    />
                  </div>

                  {filtered.length > 0 ? (
                    filtered.map((s) => (
                      <Listbox.Option key={s.name} value={s.name}>
                        {({ active, selected }) => (
                          <div
                            style={{
                              padding: "12px 16px",
                              background: active ? BG_HOVER : BG_LIGHTEST,
                              cursor: "pointer",
                              fontSize: "16px",
                              fontWeight: selected ? 600 : 400,
                              color: TEXT_DARK,
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              textAlign: "left",
                              borderBottom: "1px solid #cbd5e1",
                            }}
                          >
                            {s.name}
                          </div>
                        )}
                      </Listbox.Option>
                    ))
                  ) : (
                    <div
                      style={{
                        padding: "12px 16px",
                        color: TEXT_DARK,
                        fontSize: "16px",
                        textAlign: "left",
                      }}
                    >
                      No matches
                    </div>
                  )}
                </Listbox.Options>,
                portalContainer
              )}
          </>
        )}
      </Listbox>
    </div>
  );
}