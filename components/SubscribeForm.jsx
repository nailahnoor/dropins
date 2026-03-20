import { useState, useRef, useEffect } from "react";
import {
  CardNumberElement,
  CardExpiryElement,
  CardCvcElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import CustomPhoneInput from "../components/CustomPhoneInput";
import CustomCountrySelect from "../components/CustomCountrySelect";
import CustomStateSelect from "../components/CustomStateSelect";
import { US_STATES } from "../data/usStates";
import { COUNTRY_CODES } from "../data/countries";
import { ADDRESS_RULES } from "../data/addressRulesRequired";
import { DateTime } from "luxon";
import FormatDropdown from "./FormatDropdown";
import QuantityDropdown from "./QuantityDropdown";
import StudentNumberDropdown from "./StudentNumberDropdown";

export default function SubscribeForm() {
  const stripe = useStripe();
  const elements = useElements();

// Today in Dallas time
const today = DateTime.now().setZone("America/Chicago");

  const SquareCheck = ({ selected }) => (
    <span
      style={{
        width: 16,
        height: 16,
        borderRadius: 3,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: selected ? "#ff9900" : "#fff",
        border: selected ? "none" : "1px solid #999",
        flexShrink: 0,
        boxSizing: "border-box",
      }}
    >
      {selected && (
        <svg
          width="12"
          height="10"
          viewBox="0 0 12 10"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M1 5L4.5 9L11 1"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </span>
  );

// --- State constants ---
const [formatError, setFormatError] = useState("");

const [selectedFormat, setSelectedFormat] = useState("");

const [statusMessage, setStatusMessage] = useState("");
const [statusMessageFromAPI, setStatusMessageFromAPI] = useState("");
const [selectedStudents, setSelectedStudents] = useState(null);
const [totalPrice, setTotalPrice] = useState(0);
const [totalClasses, setTotalClasses] = useState(8); // default classes
const [selectedQuantity, setSelectedQuantity] = useState(null);
const membershipName = "PRIVATE LESSONS";

const isOnline = selectedFormat === "Online";

const getBasePricePerLesson = (classType, lessons) => {
  const online = classType === "Online";

  if (lessons >= 5) return online ? 55 : 65;
  if (lessons >= 2) return online ? 65 : 75;
  return online ? 75 : 85;
};

const getStudentAddon = (classType, students) => {
  const extraStudents = Math.max(0, students - 1);

  const perStudentFee = classType === "Online" ? 15 : 25;

  return extraStudents * perStudentFee;
};

const getTotalPrice = (classType, lessons, students) => {
  if (!classType || !lessons || !students) return 0;

  const basePerLesson = getBasePricePerLesson(classType, lessons);
  const studentAddon = getStudentAddon(classType, students);

  return (basePerLesson + studentAddon) * lessons;
};

const getTierText = (lessons, classType) => {
  if (!classType) return "";

  if (lessons >= 5)
    return `The discounted price is $${getBasePricePerLesson(
      classType,
      lessons
    )} per lesson for 5+ private lessons purchased in bulk.`;

  if (lessons >= 2)
    return `The discounted price is $${getBasePricePerLesson(
      classType,
      lessons
    )} per lesson for 2–4 private lessons purchased in bulk.`;

  return `The price is $${getBasePricePerLesson(
    classType,
    lessons
  )} per lesson for 1 private lesson.`;
};

const getStudentText = (classType) => {
  if (!classType) return "";

  const perStudentFee = classType === "Online" ? 15 : 25;

  return `Each additional student is $${perStudentFee} per lesson.`;
};

const getPricingMessage = (classType, lessons, students) => {
  if (!classType || !lessons || !students) return "";

  const totalPrice = getTotalPrice(classType, lessons, students);

  const tierText = getTierText(lessons, classType);
  const studentText = getStudentText(classType);

  const lessonWord = lessons === 1 ? "lesson" : "lessons";
  const studentWord = students === 1 ? "student" : "students";

  return `${tierText} ${studentText} The payment will be $${totalPrice} for ${lessons} ${lessonWord} with ${students} ${studentWord}.`;
};

// --- DERIVED VALUES ---
const pricingMessage = getPricingMessage(
  selectedFormat,
  selectedQuantity,
  selectedStudents
);

const total = getTotalPrice(
  selectedFormat,
  selectedQuantity,
  selectedStudents
);

  // Contact info
const [email, setEmail] = useState("");
const [contactName, setContactName] = useState("");

// Phone info
const [phoneValue, setPhoneValue] = useState("");
const [phoneCountry, setPhoneCountry] = useState("US");

// Billing info
const [billingName, setBillingName] = useState("");
const [billingCountry, setBillingCountry] = useState("US");
const [neighborhood, setNeighborhood] = useState("");

// ✅ Hidden address fields
const [addressLine1, setAddressLine1] = useState("");
const [city, setCity] = useState("");
const [stateValue, setStateValue] = useState("");
const [postalValue, setPostalValue] = useState("");
const [addressLine2, setAddressLine2] = useState("");

// Terms & messages
const [termsChecked, setTermsChecked] = useState(false);
const [errorMessage, setErrorMessage] = useState("");
const [successMessage, setSuccessMessage] = useState("");

// Loading state
const [loading, setLoading] = useState(false);

// Validation errors
const [fieldErrors, setFieldErrors] = useState({});

// Stripe card errors
const [cardNumberError, setCardNumberError] = useState("");
const [cardExpiryError, setCardExpiryError] = useState("");
const [cardCvcError, setCardCvcError] = useState("");

// Stripe card completion flags
const [cardNumberComplete, setCardNumberComplete] = useState(false);
const [cardExpiryComplete, setCardExpiryComplete] = useState(false);
const [cardCvcComplete, setCardCvcComplete] = useState(false);

// --- Rest of your helper constants and functions remain unchanged ---
const sectionTitleStyle = {
  fontSize: "14px",
  fontWeight: 600,
  margin: 0,
  marginBottom: "8px",
};
const sectionBodyStyle = { marginBottom: "20px" };

const REGION_KEYS = [
  "state","province","county","parish","oblast","department","prefecture","emirate",
  "governate","district","area","island","townland","villageortownship","suburb",
  "suburborcity","townorcity","dosi"
];

const REGION_LABELS = {
  state: "State",
  province: "Province",
  county: "County",
  parish: "Parish",
  oblast: "Oblast",
  department: "Department",
  prefecture: "Prefecture",
  emirate: "Emirate",
  governate: "Governate",
  district: "District",
  area: "Area",
  island: "Island",
  townland: "Townland",
  villageortownship: "Village or township",
  suburb: "Suburb",
  suburborcity: "Suburb or city",
  townorcity: "Town or city",
  dosi: "Do Si"
};

const POSTAL_KEYS = ["postalcode", "zip", "eircode", "cedex", "pin"];
const POSTAL_LABELS = {
  postalcode: "Postal code",
  zip: "ZIP",
  eircode: "Eircode",
  cedex: "CEDEX",
  pin: "PIN",
};

// Map field names from ADDRESS_RULES to your component state
const FIELD_STATE_MAP = {
  line1: addressLine1,
  line2: addressLine2,
  neighborhood,
  city,
  state: stateValue,
  province: stateValue,
  county: stateValue,
  parish: stateValue,
  oblast: stateValue,
  department: stateValue,
  prefecture: stateValue,
  emirate: stateValue,
  governate: stateValue,
  district: stateValue,
  area: stateValue,
  island: stateValue,
  townland: stateValue,
  villageortownship: stateValue,
  suburb: stateValue,
  suburborcity: stateValue,
  townorcity: stateValue,
  dosi: stateValue,
  postalcode: postalValue,
  zip: postalValue,
  eircode: postalValue,
  cedex: postalValue,
  pin: postalValue,
  country: billingCountry,
};

const getFieldLabel = (key) => {
  const lower = key.toLowerCase();
  if (REGION_LABELS[lower]) return REGION_LABELS[lower];
  if (POSTAL_LABELS[lower]) return POSTAL_LABELS[lower];
  if (lower === "line1") return "Address line 1";
  if (lower === "line2") return "Address line 2";
  if (lower === "city") return "City";
  if (lower === "phone") return "Phone number";
  if (lower === "billingcountry") return "Country";
  return lower.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase());
};

const getRequiredFields = (country) => {
  const rules = ADDRESS_RULES[country] || ADDRESS_RULES.US;
  return new Set(
    (rules.fields || [])
      .filter((f) => typeof f === "string" && f.startsWith("!"))
      .map((f) => f.replace(/^!/, "").toLowerCase())
  );
};

const activeFields = ADDRESS_RULES[billingCountry]?.fields || ADDRESS_RULES["US"].fields;

const formatNumber = (value, placeholder) => {
  const digits = value.replace(/\D/g, "");
  let formatted = "";
  let index = 0;
  for (let i = 0; i < placeholder.length; i++) {
    if (index >= digits.length) break;
    if (/\d/.test(placeholder[i])) {
      formatted += digits[index++];
    } else {
      formatted += placeholder[i];
    }
  }
  return formatted;
};

const requiredFields = getRequiredFields(billingCountry);

const inputBase = {
  width: "100%",
  padding: "12px 14px",
  border: "none",
  fontSize: "16px",
  fontFamily: "Montserrat, sans-serif",
  outline: "none",
  boxSizing: "border-box",
  color: "#0b5394",
  background: "transparent",
};

const invalidInput = { borderColor: "#b42318" };
const errorText = { color: "#b42318", fontSize: "12px", padding: "4px 14px 8px" };
const groupBox = {
  border: "1px solid #d0d5dd",
  borderRadius: "12px",
  overflow: "hidden",
  marginBottom: "20px",
  background: "#ffffff",
  boxShadow: "0px 2px 4px rgba(0,0,0,0.05)",
};

// ✅ Keep this
const validateForm = (form) => {
  const errors = {};
  const elements = Array.from(form.elements);

  // ─────────────────────────────────────
  // Get required fields for the selected country
  // ─────────────────────────────────────
  const rules = ADDRESS_RULES[billingCountry] || ADDRESS_RULES["US"];
  const requiredFields = new Set(
    (rules.fields || [])
      .filter((f) => typeof f === "string" && f.startsWith("!"))
      .map((f) => f.replace(/^!/, "").toLowerCase())
  );

  // ─────────────────────────────────────
  // Native required inputs (email, card name, etc.)
  // ─────────────────────────────────────
  for (const el of elements) {
    if (!el.name || !el.required) continue;
    if (!el.checkValidity()) {
      errors[el.name] = `${getFieldLabel(el.name)} is required.`;
    }
  }

  // ─────────────────────────────────────
  // Dynamic billing address validation
  // ─────────────────────────────────────
  requiredFields.forEach((field) => {
    let value = "";
    if (field === "line1") value = addressLine1;
    else if (field === "line2") value = addressLine2;
    else if (field === "neighborhood") value = neighborhood;
    else if (field === "city") value = city;
    else if (REGION_KEYS.includes(field)) value = stateValue;
    else if (POSTAL_KEYS.includes(field)) value = postalValue;
    else if (field === "country") value = billingCountry;

    if (!value || value.trim() === "") {
      const errorKey = REGION_KEYS.includes(field) ? field : field;
      errors[errorKey] = `${getFieldLabel(field)} is required.`;
    }
  });

  // ─────────────────────────────────────
  // Contact info
  // ─────────────────────────────────────
  if (!contactName || contactName.trim() === "") {
    errors.contactName = "Full name is required.";
  }
  if (!billingName || billingName.trim() === "") {
    errors.billingName = "Full name on card is required.";
  }

  // ─────────────────────────────────────
  // Phone validation
  // ─────────────────────────────────────
  if (!phoneValue || phoneValue.trim() === "") {
    errors.phoneValue = "Phone number is required.";
  }

  // ─────────────────────────────────────
  // Stripe card fields
  // ─────────────────────────────────────
  if (cardNumberError || !cardNumberComplete) {
    errors.cardNumber = cardNumberError || "Card number is required.";
  }
  if (cardExpiryError || !cardExpiryComplete) {
    errors.cardExpiry = cardExpiryError || "Expiration is required.";
  }
  if (cardCvcError || !cardCvcComplete) {
    errors.cardCvc = cardCvcError || "CVC is required.";
  }

// ─────────────────────────────────────
// Learning format validation
// ─────────────────────────────────────
if (!selectedFormat || selectedFormat.trim() === "") {
  errors.selectedFormat = "Learning format is required.";
} else {
  delete errors.selectedFormat;
}

// ─────────────────────────────────────
// Number of lessons validation
// ─────────────────────────────────────
if (!selectedQuantity || selectedQuantity <= 0) {
  errors.selectedQuantity = "Number of lessons is required.";
} else {
  delete errors.selectedQuantity;
}

// ─────────────────────────────────────
// Number of students validation
// ─────────────────────────────────────
if (!selectedStudents || selectedStudents <= 0) {
  errors.selectedStudents = "Number of students is required.";
} else {
  delete errors.selectedStudents;
}

  // ─────────────────────────────────────
  // Purchase terms checkbox
  // ─────────────────────────────────────
  if (!termsChecked) {
    errors.termsChecked = "Purchase terms checkbox is required.";
  }

  // ─────────────────────────────────────
  // Merge errors and scroll to first
  // ─────────────────────────────────────
  setFieldErrors((prev) => ({ ...prev, ...errors }));
  if (Object.keys(errors).length > 0) {
    const firstKey = Object.keys(errors)[0];
    let firstEl = form.querySelector(`[name="${firstKey}"]`);
    if (!firstEl) {
      firstEl = Array.from(form.querySelectorAll("input")).find(
        (i) =>
          i.placeholder &&
          i.placeholder.toLowerCase().includes(firstKey.replace("Value", "").toLowerCase())
      );
    }
    if (firstEl) {
      firstEl.scrollIntoView({ behavior: "smooth", block: "center" });
      firstEl.focus({ preventScroll: true });
    }
    return false;
  }
  return true;
};

const divider = { borderBottom: "1px solid #e5e7eb", margin: 0 };
const vDivider = { width: "1px", background: "#e5e7eb", alignSelf: "stretch", flexShrink: 0 };


// --------------------- Form submission ---------------------
const handleSubmit = async (e) => {
  e.preventDefault();

  // Clear previous messages
  setErrorMessage("");
  setSuccessMessage("");
  setFieldErrors({});

  // Validate form before proceeding
  if (!validateForm(e.currentTarget)) return;

  if (!stripe || !elements) {
    setErrorMessage("Stripe has not loaded yet.");
    return;
  }

  setLoading(true);

  try {
    // Get card info from Stripe
    const cardElement = elements.getElement(CardNumberElement);
    const phoneForStripe = getFormattedPhoneForStripe();

    const { error, paymentMethod } = await stripe.createPaymentMethod({
      type: "card",
      card: cardElement,
      billing_details: {
        name: billingName,
        email,
        phone: phoneForStripe,
      },
    });

    if (error) throw new Error(error.message);

    // Send subscription request to backend
    const res = await fetch("/api/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
  name: contactName,
  email,
  phone: phoneForStripe,
  paymentMethodId: paymentMethod.id,

  // ✅ NEW FIELDS (IMPORTANT)
  selectedFormat,
  selectedQuantity,
  selectedStudents,

  address: {
    line1: addressLine1,
    line2: addressLine2,
    city,
    state: stateValue,
    postal_code: postalValue,
    country: billingCountry,
  },
}),
    });

    const data = await res.json();

    if (!res.ok || data.error || !data.success)
      throw new Error(data.error || "Payment failed.");

    setSuccessMessage("Payment successful!");
  } catch (err) {
    console.error(err);
    setErrorMessage(err.message || "Something went wrong.");
  } finally {
    setLoading(false);
  }
};

// --------------------- Format phone for Stripe ---------------------
const getFormattedPhoneForStripe = () => {
  const countryData = COUNTRY_CODES.find((c) => c.code === phoneCountry);
  if (!countryData) return phoneValue;

  const digits = phoneValue.replace(/\D/g, "");
  let formatted = "";
  let index = 0;

  for (let i = 0; i < countryData.placeholder.length; i++) {
    if (index >= digits.length) break;
    if (/\d/.test(countryData.placeholder[i])) {
      formatted += digits[index++];
    } else {
      formatted += countryData.placeholder[i];
    }
  }

  return `${countryData.dial} ${formatted}`;
};

// --------------------- Render address fields ---------------------
const renderAddressFields = () => {
  const rows = [];
  const rules = ADDRESS_RULES[billingCountry] || ADDRESS_RULES["US"];
  const requiredFields = new Set(
    (rules.fields || [])
      .filter((f) => typeof f === "string" && f.startsWith("!"))
      .map((f) => f.replace(/^!/, "").toLowerCase())
  );

  const handleChange = (field, setter) => (e) => {
    setter(e.target.value);
    if (e.target.value.trim() !== "") {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const getLabel = (field) => {
    const lower = field.toLowerCase();
    if (lower === "line1") return "Address line 1";
    if (lower === "line2") return "Address line 2";
    if (lower === "neighborhood") return "Neighborhood";
    if (lower === "city") return "City";
    if (lower === "suburborcity") return "Suburb or City";
    if (lower === "island") return "Island";
    if (lower === "country") return "Country";
    if (POSTAL_KEYS.includes(lower)) return POSTAL_LABELS[lower] || lower;
    if (REGION_KEYS.includes(lower)) return REGION_LABELS[lower] || lower;
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  };

  const getValueSetter = (key) => {
    if (key === "line1") return [addressLine1, setAddressLine1];
    if (key === "line2") return [addressLine2, setAddressLine2];
    if (key === "neighborhood") return [neighborhood, setNeighborhood];
    if (key === "city") return [city, setCity];
    if (REGION_KEYS.includes(key)) return [stateValue, setStateValue];
    if (POSTAL_KEYS.includes(key)) return [postalValue, setPostalValue];
    if (key === "country") return [billingCountry, setBillingCountry];
    return ["", () => {}];
  };

  const lastIndex = activeFields.length - 1;

  for (let i = 0; i < activeFields.length; i++) {
    const raw = activeFields[i];
    const key = raw.replace(/^!/, "").toLowerCase();
    const isPostal = POSTAL_KEYS.includes(key);
    let isLastRow = i === lastIndex;

    // Handle city + postal code pairs
    if (i + 1 < activeFields.length) {
      const nextKey = activeFields[i + 1].replace(/^!/, "").toLowerCase();
      const nextIsPostal = POSTAL_KEYS.includes(nextKey);
      const isPair = (key === "city" && nextIsPostal) || (isPostal && nextKey === "city");

      if (isPair) {
        const [firstVal, firstSet] = getValueSetter(key);
        const [secondVal, secondSet] = getValueSetter(nextKey);

        rows.push(
          <div
            key={`${key}-${nextKey}`}
            style={{
              display: "flex",
              borderBottom: isLastRow ? "none" : "1px solid #e0e0e0",
              background: "white",
              alignItems: "stretch",
            }}
          >
            {/* First input */}
            <div style={{ flex: 1, display: "flex", flexDirection: "column", position: "relative" }}>
              {(key === "state" || key === "region") && billingCountry === "US" ? (
                <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
                  <CustomStateSelect
                    value={firstVal}
                    onChange={(val) => {
                      firstSet(val);
                      if (val.trim() !== "") setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
                    }}
                    onBlur={() => {
                      if (!firstVal) setFieldErrors((prev) => ({ ...prev, [key]: `${getLabel(key)} is required.` }));
                    }}
                    placeholder="State"
                    style={{ ...inputBase, border: "none" }}
                  />
                  {fieldErrors[key] && (
                    <div style={{ ...errorText, marginTop: "4px" }}>{fieldErrors[key]}</div>
                  )}
                </div>
              ) : (
                <input
                  type="text"
                  name={key}
                  placeholder={getLabel(key)}
                  value={firstVal}
                  onChange={handleChange(key, firstSet)}
                  required={requiredFields.has(key)}
                  style={{ ...inputBase, border: "none" }}
                />
              )}
              {fieldErrors[key] && !(key === "state" || key === "region") && (
                <div style={errorText}>{fieldErrors[key]}</div>
              )}
            </div>

            <div style={{ width: "1px", background: "#e5e7eb" }} />

            {/* Second input */}
            <div style={{ flex: 1, display: "flex", flexDirection: "column", position: "relative" }}>
              <input
                type="text"
                name={nextKey}
                placeholder={getLabel(nextKey)}
                value={secondVal}
                onChange={handleChange(nextKey, secondSet)}
                required={requiredFields.has(nextKey)}
                style={{ ...inputBase, border: "none" }}
              />
              {fieldErrors[nextKey] && <div style={errorText}>{`${getLabel(nextKey)} is required.`}</div>}
            </div>
          </div>
        );
        i++;
        continue;
      }
    }

    if (key === "country") continue;
    const [val, setter] = getValueSetter(key);

    // Single row US state dropdown
    if ((key === "state" || key === "region") && billingCountry === "US") {
      rows.push(
        <div
          key={key}
          style={{
            borderBottom: isLastRow ? "none" : "1px solid #e0e0e0",
            display: "flex",
            flexDirection: "column",
            position: "relative",
          }}
        >
          <CustomStateSelect
            value={val}
            onChange={(val) => {
              setter(val);
              if (val.trim() !== "") setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
            }}
            onBlur={() => {
              if (!val) setFieldErrors((prev) => ({ ...prev, [key]: `${getLabel(key)} is required.` }));
            }}
            placeholder="State"
            style={{ ...inputBase, border: "none" }}
          />
          {fieldErrors[key] && <div style={{ ...errorText, marginTop: "4px" }}>{fieldErrors[key]}</div>}
        </div>
      );
      continue;
    }

    // Default text input rows
    rows.push(
      <div key={key} style={{ borderBottom: isLastRow ? "none" : "1px solid #e0e0e0" }}>
        <input
          type="text"
          name={key}
          placeholder={getLabel(key)}
          value={val}
          onChange={handleChange(key, setter)}
          required={requiredFields.has(key)}
          style={{ ...inputBase, border: "none" }}
        />
        {fieldErrors[key] && <div style={errorText}>{`${getLabel(key)} is required.`}</div>}
      </div>
    );
  }

  return rows;
};

// --------------------- Form wrapper return ---------------------
return (
  <div
    className="subscribe-form-wrapper"
    style={{
      width: "100%",       // ensures wrapper fills container
      minWidth: 0,         // prevents flex children from expanding width
      display: "flex",
      flexDirection: "column",
      alignItems: "stretch",
      boxSizing: "border-box",
    }}
  >
    {/* HEADER / TITLE */}
    <div style={{ textAlign: "center", marginBottom: "24px" }}>
      <div
        style={{
          fontSize: "24px",
          fontWeight: 800,
          fontFamily: '"Montserrat", sans-serif',
          textTransform: "uppercase",
          marginBottom: "8px",
        }}
      >
        {membershipName}
      </div>
      <div
        style={{
          height: "4px",
          backgroundColor: "#0b5394",
          borderRadius: "2px",
          width: "100%",
          maxWidth: "100%",
          margin: "0 auto 8px auto",
        }}
      />
      <style jsx>{`
        @media (min-width: 768px) {
          .header-grouping-flex {
            gap: 40px;
            padding: 0;
          }
        }
      `}</style>
    </div>

<form onSubmit={handleSubmit} noValidate>
  {/* CONTACT DETAILS */}
  <h3 style={sectionTitleStyle}>Contact details</h3>
  <div style={groupBox}>
    {/* Email */}
    <div style={divider}>
      <input
        type="email"
        name="email"
        placeholder="email@example.com"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          if (e.target.value.trim() !== "") {
            setFieldErrors((p) => ({ ...p, email: undefined }));
          }
        }}
        required
        style={{
          ...inputBase,
          borderColor: fieldErrors.email ? "#b42318" : inputBase.borderColor,
        }}
      />
      {fieldErrors.email && (
        <div style={{ color: "#b42318", fontSize: "12px", padding: "4px 14px" }}>
          {fieldErrors.email}
        </div>
      )}
    </div>

    {/* Full Name */}
    <div style={divider}>
      <input
        type="text"
        name="contactName"
        placeholder="Full name"
        value={contactName}
        onChange={(e) => {
          setContactName(e.target.value);
          if (e.target.value.trim() !== "") {
            setFieldErrors((p) => ({ ...p, contactName: undefined }));
          }
        }}
        required
        style={{
          ...inputBase,
          borderColor: fieldErrors.contactName ? "#b42318" : inputBase.borderColor,
        }}
      />
      {fieldErrors.contactName && (
        <div style={{ color: "#b42318", fontSize: "12px", padding: "4px 14px" }}>
          {fieldErrors.contactName}
        </div>
      )}
    </div>

    {/* Phone + Country */}
    <div style={{ position: "relative", margin: "0", padding: "0" }}>
      <CustomPhoneInput
        country={phoneCountry}
        onCountryChange={(val) => {
          setPhoneCountry(val);
          const digits = phoneValue.replace(/\D/g, "");
          const expectedDigits =
            COUNTRY_CODES.find((c) => c.code === val)?.placeholder.replace(/\D/g, "").length || 0;
          if (digits.length === expectedDigits) {
            setFieldErrors((prev) => ({ ...prev, phoneValue: undefined }));
          }
        }}
        value={phoneValue}
        onChange={(val) => {
          setPhoneValue(val);
          const digits = val.replace(/\D/g, "");
          const expectedDigits =
            COUNTRY_CODES.find((c) => c.code === phoneCountry)?.placeholder.replace(/\D/g, "")
              .length || 0;
          if (digits.length === expectedDigits) {
            setFieldErrors((prev) => ({ ...prev, phoneValue: undefined }));
          }
        }}
        style={{ borderColor: fieldErrors.phoneValue ? "#b42318" : "#d0d5dd" }}
      />

      {/* Phone error */}
      {fieldErrors.phoneValue && (
        <div style={{ color: "#b42318", fontSize: "12px", padding: "4px 14px 8px" }}>
          {fieldErrors.phoneValue}
        </div>
      )}

      {/* 🔒 Hidden native input for browser validation */}
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        required
        value={phoneValue || ""}
        onChange={() => {}}
        style={{ position: "absolute", opacity: 0, height: 0, pointerEvents: "none" }}
      />
    </div>
  </div>
{/* CARD INFORMATION */}
<h3 style={sectionTitleStyle}>Card information</h3>
<div style={groupBox}>
  {/* Name on card */}
  <div style={divider}>
    <input
      type="text"
      name="billingName"
      placeholder="Full name on card"
      value={billingName}
      onChange={(e) => {
        setBillingName(e.target.value);
        if (e.target.value.trim() !== "") {
          setFieldErrors((p) => ({ ...p, billingName: undefined }));
        }
      }}
      required
      style={{
        ...inputBase,
        borderColor: fieldErrors.billingName ? "#b42318" : inputBase.borderColor,
      }}
    />
    {fieldErrors.billingName && (
      <div
        style={{
          color: "#b42318",
          fontSize: "12px",
          paddingLeft: "14px",
          paddingTop: "4px",
          paddingBottom: "8px",
        }}
      >
        {fieldErrors.billingName}
      </div>
    )}
  </div>

  {/* Card Number */}
  <div style={divider}>
    <div
      style={{
        ...inputBase,
        borderColor: fieldErrors.cardNumber ? "#b42318" : inputBase.borderColor,
        height: "44px",
      }}
    >
      <CardNumberElement
        options={{
          placeholder: "1234 1234 1234 1234",
          style: {
            base: {
              fontFamily: '"Montserrat", sans-serif',
              fontSize: "16px",
              color: "#0b5394",
              "::placeholder": { color: "#5a82b0" },
              padding: "0 14px",
              height: "44px",
            },
            invalid: { color: "#b42318" },
          },
        }}
        onChange={(e) => {
          setCardNumberError(e.error ? e.error.message : "");
          setCardNumberComplete(e.complete);
          if (e.complete) {
            setFieldErrors((p) => ({ ...p, cardNumber: undefined }));
          }
        }}
      />
    </div>
    {fieldErrors.cardNumber && (
      <div
        style={{
          color: "#b42318",
          fontSize: "12px",
          paddingLeft: "14px",
          paddingTop: "4px",
          paddingBottom: "8px",
        }}
      >
        {fieldErrors.cardNumber}
      </div>
    )}
  </div>

  {/* Expiration & CVC */}
  <div style={{ display: "flex" }}>
    {/* Expiration */}
    <div style={{ flex: 1, paddingRight: "7px" }}>
      <div
        style={{
          ...inputBase,
          borderColor: fieldErrors.cardExpiry ? "#b42318" : inputBase.borderColor,
          height: "44px",
        }}
      >
        <CardExpiryElement
          options={{
            placeholder: "MM / YY",
            style: {
              base: {
                fontFamily: '"Montserrat", sans-serif',
                fontSize: "16px",
                color: "#0b5394",
                "::placeholder": { color: "#5a82b0" },
                padding: "0 14px",
                height: "44px",
              },
              invalid: { color: "#b42318" },
            },
          }}
          onChange={(e) => {
            setCardExpiryError(e.error ? e.error.message : "");
            setCardExpiryComplete(e.complete);
            if (e.complete) {
              setFieldErrors((p) => ({ ...p, cardExpiry: undefined }));
            }
          }}
        />
      </div>
      {fieldErrors.cardExpiry && (
        <div
          style={{
            color: "#b42318",
            fontSize: "12px",
            paddingLeft: "14px",
            paddingTop: "4px",
            paddingBottom: "8px",
          }}
        >
          {fieldErrors.cardExpiry}
        </div>
      )}
    </div>

    <div style={vDivider} />

    {/* CVC */}
    <div style={{ flex: 1, paddingLeft: "7px" }}>
      <div
        style={{
          ...inputBase,
          borderColor: fieldErrors.cardCvc ? "#b42318" : inputBase.borderColor,
          height: "44px",
        }}
      >
        <CardCvcElement
          options={{
            placeholder: "CVC",
            style: {
              base: {
                fontFamily: '"Montserrat", sans-serif',
                fontSize: "16px",
                color: "#0b5394",
                "::placeholder": { color: "#5a82b0" },
                padding: "0 14px",
                height: "44px",
              },
              invalid: { color: "#b42318" },
            },
          }}
          onChange={(e) => {
            setCardCvcError(e.error ? e.error.message : "");
            setCardCvcComplete(e.complete);
            if (e.complete) {
              setFieldErrors((p) => ({ ...p, cardCvc: undefined }));
            }
          }}
        />
      </div>
      {fieldErrors.cardCvc && (
        <div
          style={{
            color: "#b42318",
            fontSize: "12px",
            paddingLeft: "14px",
            paddingTop: "4px",
            paddingBottom: "8px",
          }}
        >
          {fieldErrors.cardCvc}
        </div>
      )}
    </div>
  </div>
</div>

{/* BILLING ADDRESS */}
<h3 style={sectionTitleStyle}>Billing address</h3>
<div style={groupBox}>
  <div style={divider}>
    <div style={{ position: "relative" }}>
      <CustomCountrySelect
        value={billingCountry}
        onChange={(val) => {
          setBillingCountry(val);
          setStateValue("");
          setPostalValue("");
          setNeighborhood("");
          if (val) {
            setFieldErrors((p) => ({ ...p, billingCountry: undefined })); // clear error on selection
          }
        }}
      />
      {/* 🔒 Native required input for browser validation */}
      <input
        type="text"
        name="billingCountry"
        value={billingCountry}
        required
        onChange={(e) => {
          setBillingCountry(e.target.value);
          if (e.target.value.trim() !== "") {
            setFieldErrors((p) => ({ ...p, billingCountry: undefined }));
          }
        }}
        tabIndex={-1}
        style={{ position: "absolute", opacity: 0, pointerEvents: "none", height: 0 }}
      />
    </div>
    {fieldErrors.billingCountry && (
      <div style={{ color: "#b42318", fontSize: "12px", padding: "4px 14px 8px" }}>
        {fieldErrors.billingCountry}
      </div>
    )}
  </div>

  {/* Dynamic address fields */}
  {renderAddressFields({
    onFieldChange: (field, value) => {
      switch (field) {
        case "addressLine1":
          setAddressLine1(value);
          if (value.trim() !== "") setFieldErrors((p) => ({ ...p, addressLine1: undefined }));
          break;
        case "city":
          setCity(value);
          if (value.trim() !== "") setFieldErrors((p) => ({ ...p, city: undefined }));
          break;
        case "stateValue":
          setStateValue(value);
          if (value.trim() !== "") setFieldErrors((p) => ({ ...p, stateValue: undefined }));
          break;
        case "postalValue":
          setPostalValue(value);
          if (value.trim() !== "") setFieldErrors((p) => ({ ...p, postalValue: undefined }));
          break;
        case "neighborhood":
          setNeighborhood(value);
          if (value.trim() !== "") setFieldErrors((p) => ({ ...p, neighborhood: undefined }));
          break;
        default:
          break;
      }
    },
  })}

  {/* Hidden inputs for browser autofill & native validation */}
  <div style={{ position: "relative", width: 0, height: 0, overflow: "hidden" }}>
    {/* Address Line 1 */}
    {requiredFields.has("line1") && (
      <input
        type="text"
        required
        value={addressLine1}
        onChange={(e) => setAddressLine1(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        style={{ position: "absolute", opacity: 0, height: 0, pointerEvents: "none" }}
      />
    )}
    {/* Address Line 2 */}
    {requiredFields.has("line2") && (
      <input
        type="text"
        required
        value={addressLine2}
        onChange={(e) => setAddressLine2(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        style={{ position: "absolute", opacity: 0, height: 0, pointerEvents: "none" }}
      />
    )}
    {/* Neighborhood */}
    {requiredFields.has("neighborhood") && (
      <input
        type="text"
        required
        value={neighborhood}
        onChange={(e) => setNeighborhood(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        style={{ position: "absolute", opacity: 0, height: 0, pointerEvents: "none" }}
      />
    )}
    {/* City */}
    {requiredFields.has("city") && (
      <input
        type="text"
        required
        value={city}
        onChange={(e) => setCity(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        style={{ position: "absolute", opacity: 0, height: 0, pointerEvents: "none" }}
      />
    )}

    {/* State / Province / Other region variants */}
    {REGION_KEYS.filter((key) => requiredFields.has(key)).map((key) => (
      <input
        key={key}
        type="text"
        required
        value={stateValue}
        onChange={(e) => setStateValue(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        style={{ position: "absolute", opacity: 0, height: 0, pointerEvents: "none" }}
      />
    ))}

    {/* Postal code / ZIP / Eircode / PIN variants */}
    {POSTAL_KEYS.filter((key) => requiredFields.has(key)).map((key) => (
      <input
        key={key}
        type="text"
        required
        value={postalValue}
        onChange={(e) => setPostalValue(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        style={{ position: "absolute", opacity: 0, height: 0, pointerEvents: "none" }}
      />
    ))}

    {/* Country */}
    {requiredFields.has("country") && (
      <input
        type="text"
        required
        value={billingCountry}
        onChange={() => {}}
        tabIndex={-1}
        autoComplete="off"
        style={{ position: "absolute", opacity: 0, height: 0, pointerEvents: "none" }}
      />
    )}
  </div>
</div>

{/* LESSON DETAILS */}
<h3 style={sectionTitleStyle}>Lesson details</h3>

<div style={groupBox}>

  {/* LEARNING FORMAT */}
  <div style={divider}>
    <div style={{ position: "relative" }}>
      <FormatDropdown
        value={selectedFormat}
        onChange={(value) => {
          // ✅ NO NORMALIZATION — use exact UI value
          setSelectedFormat(value);

          setStatusMessage("");
          setStatusMessageFromAPI("");

          setFieldErrors((prev) => ({
            ...prev,
            selectedFormat: undefined,
          }));
        }}
        placeholder="Learning format"
      />

      {fieldErrors.selectedFormat && (
        <div
          style={{
            color: "#b42318",
            fontSize: "12px",
            paddingLeft: "14px",
            paddingTop: "4px",
            paddingBottom: "8px",
          }}
        >
          {fieldErrors.selectedFormat}
        </div>
      )}
    </div>
  </div>

  {/* QUANTITY */}
  <div style={divider}>
    <div style={{ position: "relative" }}>
      <QuantityDropdown
        value={selectedQuantity}
        onChange={(value) => {
          setSelectedQuantity(Number(value));

          setFieldErrors((prev) => ({
            ...prev,
            selectedQuantity: undefined,
          }));
        }}
        placeholder="Number of lessons"
      />

      {fieldErrors.selectedQuantity && (
        <div
          style={{
            color: "#b42318",
            fontSize: "12px",
            paddingLeft: "14px",
            paddingTop: "4px",
            paddingBottom: "8px",
          }}
        >
          {fieldErrors.selectedQuantity}
        </div>
      )}
    </div>
  </div>

  {/* STUDENTS */}
  <div>
    <div style={{ position: "relative" }}>
      <StudentNumberDropdown
        value={selectedStudents}
        onChange={(value) => {
          setSelectedStudents(Number(value));

          setFieldErrors((prev) => ({
            ...prev,
            selectedStudents: undefined,
          }));
        }}
        placeholder="Number of students"
      />

      {fieldErrors.selectedStudents && (
        <div
          style={{
            color: "#b42318",
            fontSize: "12px",
            paddingLeft: "14px",
            paddingTop: "4px",
            paddingBottom: "8px",
          }}
        >
          {fieldErrors.selectedStudents}
        </div>
      )}
    </div>
  </div>

</div>

{/* PRICING MESSAGE (UNDER GROUP BOX) */}
{selectedFormat && selectedQuantity && selectedStudents && (
  <div
    style={{
      marginTop: "-16px",        // ✅ pushes it away from group box
      marginBottom: "8px",     // ✅ creates breathing room before next section (Purchase Terms)
      padding: "6px 14px 8px 14px",
      fontSize: "13px",
      lineHeight: 1.4,
      color: "#ff9900",
      fontWeight: 500,
      borderRadius: "8px",      // optional but helps visually "belong" to group
    }}
  >
    {getPricingMessage(
      selectedFormat,
      selectedQuantity,
      selectedStudents
    )}
  </div>
)}

{/* PURCHASE TERMS */}
<h3 style={{ ...sectionTitleStyle, marginBottom: "8px" }}>Purchase terms</h3>
<ul
  style={{
    fontSize: "13px",
    paddingLeft: "18px",
    marginTop: "0 px", // pulls the list up to visually match
    marginBottom: "20px",
    lineHeight: "1.4",
    listStyleType: "disc",
    paddingTop: 0,
    paddingBottom: 0,
  }}
>
  <li style={{ marginBottom: "6px" }}>
    <span style={{ fontWeight: 600 }}>All sales are final and non-transferable</span>. No refunds, credits, or exchanges.
  </li>

</ul>

{/* Custom Checkbox */}
<label
  style={{
    fontSize: "13px",
    display: "flex",
    gap: "8px",
    alignItems: "center",
    marginBottom: "20px",
    cursor: "pointer",
    userSelect: "none",
  }}
>
  {/* Hidden native checkbox */}
  <input
    type="checkbox"
    checked={termsChecked}
    onChange={(e) => {
      setTermsChecked(e.target.checked);
      if (e.target.checked) {
        setFieldErrors((p) => ({ ...p, termsChecked: undefined }));
      }
    }}
    style={{ position: "absolute", opacity: 0, width: 0, height: 0 }}
  />
  {/* Custom square */}
  <span
    style={{
      width: "16px",
      height: "16px",
      borderRadius: "3px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: termsChecked ? "#ff9900" : "#fff", // orange when checked
      border: termsChecked ? "none" : "1px solid #999", // <-- remove border when filled
      transition: "background 0.2s, border 0.2s",
      flexShrink: 0,
      boxSizing: "border-box",
      outline: "none", // remove any focus outline
    }}
  >
    {termsChecked && (
      <svg width="12" height="10" viewBox="0 0 12 10" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M1 5L4.5 9L11 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )}
  </span>
  {/* Label text */}
  <span>I have read and agree to the purchase terms.</span>
</label>
{fieldErrors.termsChecked && (
  <div
    style={{
      color: "#b42318",
      fontSize: "12px",
      marginTop: "-10px", // keeps it tight to checkbox
      marginBottom: "12px",
    }}
  >
    {fieldErrors.termsChecked}
  </div>
)}

{/* PAY BUTTON */}
<p style={{marginBottom:"10px"}}>
</p>
<button
  type="submit"
  disabled={loading || successMessage || !stripe || !elements}
  style={{
    width: "100%",
    padding: "16px",
    background: successMessage ? "#ffcc80" : "#ff9900",
    color: successMessage ? "#ffffff" : "white",
    border: "none",
    borderRadius: "10px",
    fontSize: "16px",
    fontWeight: 700,
    textTransform: "uppercase",
    cursor: loading || successMessage ? "not-allowed" : "pointer",
    fontFamily: "Montserrat, sans-serif",
    transition: "all 0.3s ease",
    boxShadow: successMessage ? "0 4px 15px rgba(0,0,0,0.1)" : "0 4px 10px rgba(0,0,0,0.1)",
  }}
>
  {loading
  ? "PROCESSING…"
  : successMessage
  ? "PAYMENT SUCCESSFUL!"
  : total > 0
  ? `PAY $${total.toFixed(2)}`
  : "PAY"}
</button>
</form>
</div>
);
};

