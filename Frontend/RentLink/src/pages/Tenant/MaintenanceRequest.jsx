import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import baseApi from "../../utils/baseApi";
import {
  Calendar,
  Droplets,
  Home,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Plus,
  Send,
  Settings,
  Upload,
  User,
  Wrench,
  X,
  Zap,
} from "lucide-react";

const MAX_FILES = 3; // same limit as the backend

const EMPTY_FORM = {
  category: "general",
  urgency: "medium",
  description: "",
  medias: [],
};

const CATEGORIES = {
  plumbing: Droplets,
  electrical: Zap,
  general: Settings,
  other: Wrench,
};

const URGENCY_STYLES = {
  low: "bg-green-100 text-green-800",
  medium: "bg-amber-100 text-amber-800",
  high: "bg-red-100 text-red-800",
};

const STATUS_STYLES = {
  pending: "bg-amber-100 text-amber-800",
  "in progress": "bg-blue-100 text-blue-800",
  completed: "bg-green-100 text-green-800",
};

// Messages are stored as "tenant: text" or "Landlord: text"
const parseMessage = (message) => {
  const prefix = /^(tenant|landlord):\s*/i.exec(message);
  return {
    sender: prefix ? prefix[1].toLowerCase() : null,
    text: prefix ? message.slice(prefix[0].length) : message,
  };
};

// One maintenance request. Also used on the landlord's page.
// onMessages(requestId, messages) is called after a message is sent.
export const RequestCard = ({ request, viewer, onMessages, children }) => {
  const { auth } = useAuth();
  const [reply, setReply] = useState("");
  const [replyError, setReplyError] = useState("");
  const [sending, setSending] = useState(false);
  const conversationRef = useRef(null);

  const CategoryIcon = CATEGORIES[request.category] || Wrench;

  // Keep the newest message in view
  useEffect(() => {
    const box = conversationRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [request.messages?.length]);

  const sendReply = async (e) => {
    e.preventDefault();
    if (!reply.trim()) return;

    setSending(true);
    setReplyError("");
    try {
      const res = await fetch(`${baseApi}/api/maintenance/message/${request._id}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${auth.accessToken}`,
        },
        body: JSON.stringify({ message: reply }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      onMessages(request._id, data.messages);
      setReply("");
    } catch (err) {
      console.error("Error sending message:", err);
      setReplyError("Could not send your message. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <article className="flex flex-col gap-4 p-5 bg-white border border-gray-200 rounded-xl">
      <div className="flex flex-wrap items-center gap-2">
        <span className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
          <CategoryIcon size={18} />
        </span>
        <div className="flex-1">
          <h3 className="font-semibold text-gray-900 capitalize">{request.category}</h3>
          <p className="flex items-center gap-1 text-xs text-gray-500">
            <Calendar size={12} />
            {new Date(request.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}
          </p>
        </div>
        <span className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${URGENCY_STYLES[request.urgency]}`}>
          {request.urgency} priority
        </span>
        <span className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${STATUS_STYLES[request.status]}`}>
          {request.status}
        </span>
      </div>

      <p className="text-sm text-gray-700 whitespace-pre-line break-words">{request.description}</p>

      {request.medias?.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {request.medias.map((url, index) => (
            <a key={url} href={url} target="_blank" rel="noreferrer">
              <img
                src={url}
                alt={`Attachment ${index + 1}`}
                className="w-20 h-20 object-cover rounded-lg border border-gray-200 bg-gray-100 text-xs hover:opacity-80"
              />
            </a>
          ))}
        </div>
      )}

      {request.messages?.length > 0 && (
        <div ref={conversationRef} className="flex flex-col gap-2 p-3 max-h-60 overflow-y-auto rounded-lg bg-gray-50">
          {request.messages.map((message, index) => {
            const { sender, text } = parseMessage(message);
            const isMine = sender === viewer;
            return (
              <div
                key={index}
                className={`max-w-[85%] px-3 py-2 rounded-lg text-sm break-words ${
                  isMine ? "self-end bg-indigo-600 text-white" : "self-start bg-white border border-gray-200 text-gray-800"
                }`}
              >
                {sender && (
                  <span className={`block text-xs capitalize ${isMine ? "text-indigo-100" : "text-gray-500"}`}>
                    {isMine ? "You" : sender}
                  </span>
                )}
                {text}
              </div>
            );
          })}
        </div>
      )}

      <form onSubmit={sendReply}>
        <div className="flex gap-2">
          <input
            type="text"
            maxLength={1000}
            aria-label={`Message to ${viewer === "tenant" ? "landlord" : "tenant"}`}
            placeholder={`Write to your ${viewer === "tenant" ? "landlord" : "tenant"}...`}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            className="flex-1 min-w-0 px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-2 focus:outline-indigo-600"
          />
          <button
            type="submit"
            aria-label="Send message"
            disabled={sending || !reply.trim()}
            className="px-3 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
          >
            {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          </button>
        </div>
        {replyError && <p role="alert" className="mt-2 text-sm text-red-700">{replyError}</p>}
      </form>

      {children}
    </article>
  );
};

// Name, phone and email of the other person. Also used on the landlord's page.
export const ContactDetails = ({ name, phone, email }) => (
  <div className="min-w-0 text-sm text-gray-600">
    <p className="flex items-center gap-1.5 font-medium text-gray-900">
      <User size={14} className="shrink-0" /> {name}
    </p>
    {phone && (
      <a href={`tel:${phone}`} className="flex items-center gap-1.5 hover:underline">
        <Phone size={14} className="shrink-0" /> {phone}
      </a>
    )}
    {email && (
      <a href={`mailto:${email}`} className="flex items-center gap-1.5 break-all hover:underline">
        <Mail size={14} className="shrink-0" /> {email}
      </a>
    )}
  </div>
);

// Popup window. Also used on the landlord's page.
export const Modal = ({ title, onClose, children }) => {
  useEffect(() => {
    const closeOnEscape = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-black/50">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-lg max-h-full overflow-y-auto p-6 bg-white rounded-xl shadow-xl"
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="p-1 rounded text-gray-500 hover:bg-gray-100 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

// A row of buttons where one is selected. Also used on the landlord's page.
export const ChoiceButtons = ({ label, options, value, onChange }) => (
  <fieldset>
    <legend className="mb-2 text-sm font-medium text-gray-700">{label}</legend>
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={`flex-1 px-3 py-2 rounded-lg border text-sm font-medium capitalize whitespace-nowrap cursor-pointer ${
            value === option
              ? "border-indigo-600 bg-indigo-50 text-indigo-700"
              : "border-gray-300 text-gray-600 hover:bg-gray-50"
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  </fieldset>
);

export const MaintenanceRequests = () => {
  const { auth } = useAuth();
  const [properties, setProperties] = useState([]);
  const [requests, setRequests] = useState({}); // propertyId -> requests
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  const [formProperty, setFormProperty] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const getJson = async (path) => {
      const res = await fetch(`${baseApi}${path}`, {
        headers: { Authorization: `Bearer ${auth.accessToken}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      return data;
    };

    const load = async () => {
      try {
        const { properties: rented } = await getJson("/api/property/tenant/rented-properties");
        const lists = await Promise.all(
          rented.map(async ({ _id }) => {
            const data = await getJson(`/api/maintenance/tenant/${_id}`);
            return [_id, data.requests?.[0]?.requests || []];
          })
        );
        setProperties(rented);
        setRequests(Object.fromEntries(lists));
      } catch (err) {
        console.error(err);
        setError("Could not load your maintenance requests. Please refresh the page.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [auth.accessToken]);

  const openForm = (property) => {
    setForm(EMPTY_FORM);
    setFormError("");
    setFormProperty(property);
  };

  const closeForm = useCallback(() => setFormProperty(null), []);

  const updateForm = (changes) => setForm((prev) => ({ ...prev, ...changes }));

  const addFiles = (e) => {
    const medias = [...form.medias, ...e.target.files];
    e.target.value = ""; // lets the same file be picked again after removing it
    setFormError(medias.length > MAX_FILES ? `You can add up to ${MAX_FILES} files.` : "");
    updateForm({ medias: medias.slice(0, MAX_FILES) });
  };

  const updateMessages = (propertyId, requestId, messages) =>
    setRequests((prev) => ({
      ...prev,
      [propertyId]: prev[propertyId].map((r) => (r._id === requestId ? { ...r, messages } : r)),
    }));

  const submitRequest = async (e) => {
    e.preventDefault();
    if (form.medias.length === 0) {
      setFormError("Add at least one photo of the issue.");
      return;
    }

    const propertyId = formProperty._id;
    const formData = new FormData();
    formData.append("propertyId", propertyId);
    formData.append("category", form.category);
    formData.append("urgency", form.urgency);
    formData.append("description", form.description);
    form.medias.forEach((file) => formData.append("medias", file));

    setSubmitting(true);
    setFormError("");
    try {
      const res = await fetch(`${baseApi}/api/maintenance/tenant/create`, {
        method: "POST",
        headers: { Authorization: `Bearer ${auth.accessToken}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      setRequests((prev) => ({
        ...prev,
        [propertyId]: [data.request, ...(prev[propertyId] || [])],
      }));
      setFilter("all");
      closeForm();
    } catch (err) {
      console.error(err);
      setFormError(err.message || "Could not submit the request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 p-16 text-gray-600">
        <Loader2 size={20} className="animate-spin" /> Loading maintenance requests...
      </div>
    );
  }

  const allRequests = Object.values(requests).flat();

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8">
      <header className="p-6 mb-6 rounded-xl text-white bg-gradient-to-br from-[#667eea] to-[#764ba2]">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Wrench size={24} /> Maintenance Requests
        </h1>
        <p className="mt-1">Report an issue in your home and follow its progress.</p>
      </header>

      {error && <p role="alert" className="p-4 rounded-lg bg-red-50 text-red-700">{error}</p>}

      {!error && properties.length === 0 && (
        <div className="p-12 text-center bg-white border border-gray-200 rounded-xl text-gray-600">
          <Home size={36} className="mx-auto mb-3 text-gray-400" />
          <p className="font-medium text-gray-900">No rented properties yet</p>
          <p className="text-sm">You can report issues here once you are renting a property.</p>
        </div>
      )}

      {allRequests.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          {["all", ...Object.keys(STATUS_STYLES)].map((status) => (
            <button
              key={status}
              type="button"
              aria-pressed={filter === status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-full border text-sm font-medium capitalize cursor-pointer ${
                filter === status
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              {status} ({status === "all" ? allRequests.length : allRequests.filter((r) => r.status === status).length})
            </button>
          ))}
        </div>
      )}

      {properties.map((property) => {
        const propertyRequests = requests[property._id] || [];
        const visible = propertyRequests.filter((r) => filter === "all" || r.status === filter);

        return (
          <section key={property._id} className="mb-8">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900">
                  <Home size={18} /> {property.title}
                </h2>
                <p className="flex items-center gap-1 text-sm text-gray-600">
                  <MapPin size={14} /> {property.address}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openForm(property)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 cursor-pointer"
              >
                <Plus size={16} /> New request
              </button>
            </div>

            {property.landlordId && (
              <div className="p-4 mb-4 bg-white border border-gray-200 rounded-xl">
                <p className="mb-1 text-xs font-medium text-gray-500">Your landlord</p>
                <ContactDetails
                  name={property.landlordId.name}
                  phone={property.landlordId.contactInfo}
                  email={property.landlordId.email}
                />
              </div>
            )}

            {visible.length > 0 ? (
              <div className="grid items-start gap-4 lg:grid-cols-2">
                {visible.map((request) => (
                  <RequestCard
                    key={request._id}
                    request={request}
                    viewer="tenant"
                    onMessages={(requestId, messages) => updateMessages(property._id, requestId, messages)}
                  />
                ))}
              </div>
            ) : (
              <p className="p-8 text-center text-sm text-gray-600 bg-white border border-dashed border-gray-300 rounded-xl">
                {propertyRequests.length === 0
                  ? "No requests yet. Use New request to report an issue."
                  : `No ${filter} requests for this property.`}
              </p>
            )}
          </section>
        );
      })}

      {formProperty && (
        <Modal title={`New request for ${formProperty.title}`} onClose={closeForm}>
          <form onSubmit={submitRequest} className="flex flex-col gap-5">
            <ChoiceButtons
              label="What is it about?"
              options={Object.keys(CATEGORIES)}
              value={form.category}
              onChange={(category) => updateForm({ category })}
            />
            <ChoiceButtons
              label="How urgent is it?"
              options={Object.keys(URGENCY_STYLES)}
              value={form.urgency}
              onChange={(urgency) => updateForm({ urgency })}
            />

            <label className="text-sm font-medium text-gray-700">
              Describe the issue
              <textarea
                required
                rows={4}
                placeholder="For example: the kitchen tap has been leaking since Monday"
                value={form.description}
                onChange={(e) => updateForm({ description: e.target.value })}
                className="block w-full mt-2 p-3 border border-gray-300 rounded-lg font-normal text-gray-900 focus:outline-2 focus:outline-indigo-600"
              />
            </label>

            <div>
              <p className="mb-2 text-sm font-medium text-gray-700">
                Photos ({form.medias.length}/{MAX_FILES}, at least one)
              </p>
              {form.medias.map((file, index) => (
                <div key={index} className="flex items-center gap-2 px-3 py-2 mb-2 rounded-lg bg-gray-50 text-sm text-gray-700">
                  <span className="flex-1 truncate">{file.name}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${file.name}`}
                    onClick={() => updateForm({ medias: form.medias.filter((_, i) => i !== index) })}
                    className="p-1 rounded text-gray-500 hover:bg-gray-200 cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
              {form.medias.length < MAX_FILES && (
                <label className="flex items-center justify-center gap-2 p-4 border-2 border-dashed border-gray-300 rounded-lg text-sm text-gray-600 hover:border-indigo-400 focus-within:border-indigo-600 cursor-pointer">
                  <Upload size={18} /> Choose photos
                  <input type="file" multiple accept="image/*,video/*" onChange={addFiles} className="sr-only" />
                </label>
              )}
            </div>

            {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700 disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed"
            >
              {submitting && <Loader2 size={18} className="animate-spin" />}
              {submitting ? "Submitting..." : "Submit request"}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
};
