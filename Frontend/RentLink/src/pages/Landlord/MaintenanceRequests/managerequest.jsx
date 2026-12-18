import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../../context/AuthContext";
import baseApi from "../../../utils/baseApi";
import { ChoiceButtons, ContactDetails, Modal, RequestCard } from "../../Tenant/MaintenanceRequest";
import {
  CheckCircle,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  Edit3,
  Hourglass,
  Loader2,
  MapPin,
  Search,
  Wrench,
} from "lucide-react";

const STATUSES = ["pending", "in progress", "completed"];

// Summary cards at the top, which also work as the status filter
const STATUS_CARDS = [
  { status: "all", label: "All requests", icon: <ClipboardList size={20} />, color: "bg-indigo-50 text-indigo-600" },
  { status: "pending", label: "Pending", icon: <Hourglass size={20} />, color: "bg-amber-50 text-amber-700" },
  { status: "in progress", label: "In progress", icon: <Clock size={20} />, color: "bg-blue-50 text-blue-600" },
  { status: "completed", label: "Completed", icon: <CheckCircle size={20} />, color: "bg-green-50 text-green-700" },
];

export const LandlordMaintenanceHub = () => {
  const { auth } = useAuth();
  const [propertiesData, setPropertiesData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [collapsed, setCollapsed] = useState({}); // propertyId -> true when hidden

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterUrgency, setFilterUrgency] = useState("all");

  const [selectedRequest, setSelectedRequest] = useState(null);
  const [updateForm, setUpdateForm] = useState({ status: "", message: "" });
  const [updateError, setUpdateError] = useState("");
  const [updating, setUpdating] = useState(false);

  const fetchMaintenanceRequests = useCallback(async () => {
    try {
      const res = await fetch(`${baseApi}/api/maintenance/landlord`, {
        headers: { Authorization: `Bearer ${auth.accessToken}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setPropertiesData(data.data || []);
      setError("");
    } catch (err) {
      console.error("Error fetching maintenance requests:", err);
      setError("Could not load maintenance requests. Please refresh the page.");
    } finally {
      setLoading(false);
    }
  }, [auth.accessToken]);

  useEffect(() => {
    fetchMaintenanceRequests();
  }, [fetchMaintenanceRequests]);

  const openUpdateModal = (request) => {
    setUpdateForm({ status: request.status, message: "" });
    setUpdateError("");
    setSelectedRequest(request);
  };

  const closeUpdateModal = useCallback(() => setSelectedRequest(null), []);

  const updateMessages = (requestId, messages) =>
    setPropertiesData((prev) =>
      prev.map((data) => ({
        ...data,
        requests: data.requests.map((r) => (r._id === requestId ? { ...r, messages } : r)),
      }))
    );

  const handleUpdateRequest = async (e) => {
    e.preventDefault();
    setUpdating(true);
    setUpdateError("");
    try {
      const res = await fetch(`${baseApi}/api/maintenance/landlord/update/${selectedRequest._id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${auth.accessToken}`,
        },
        body: JSON.stringify(updateForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      await fetchMaintenanceRequests();
      closeUpdateModal();
    } catch (err) {
      console.error("Error updating request:", err);
      setUpdateError(err.message || "Could not update the request. Please try again.");
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 p-16 text-gray-600">
        <Loader2 size={20} className="animate-spin" /> Loading maintenance requests...
      </div>
    );
  }

  const allRequests = propertiesData.flatMap((data) => data.requests);
  const countFor = (status) =>
    status === "all" ? allRequests.length : allRequests.filter((r) => r.status === status).length;

  // Keep only matching requests, and only properties that still have some
  const search = searchTerm.trim().toLowerCase();
  const visibleProperties = propertiesData
    .map((data) => ({
      ...data,
      requests: data.requests.filter(
        (request) =>
          (filterStatus === "all" || request.status === filterStatus) &&
          (filterUrgency === "all" || request.urgency === filterUrgency) &&
          [data.property.title, data.property.address, request.tenant.name, request.description].some((text) =>
            text?.toLowerCase().includes(search)
          )
      ),
    }))
    .filter((data) => data.requests.length > 0);

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8">
      <header className="p-6 mb-6 rounded-xl text-white bg-gradient-to-br from-[#667eea] to-[#764ba2]">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Wrench size={24} /> Maintenance Requests
        </h1>
        <p className="mt-1">Review issues from your tenants and keep them updated.</p>
      </header>

      {error && <p role="alert" className="p-4 mb-6 rounded-lg bg-red-50 text-red-700">{error}</p>}

      <div className="grid grid-cols-2 gap-3 mb-6 lg:grid-cols-4">
        {STATUS_CARDS.map(({ status, label, icon, color }) => (
          <button
            key={status}
            type="button"
            aria-pressed={filterStatus === status}
            onClick={() => setFilterStatus(status)}
            className={`flex items-center gap-3 p-4 text-left bg-white border rounded-xl cursor-pointer ${
              filterStatus === status
                ? "border-indigo-600 ring-1 ring-indigo-600"
                : "border-gray-200 hover:border-indigo-300"
            }`}
          >
            <span className={`p-2 rounded-lg ${color}`}>{icon}</span>
            <span>
              <span className="block text-2xl font-bold text-gray-900">{countFor(status)}</span>
              <span className="block text-sm text-gray-600">{label}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3 mb-6 sm:flex-row">
        <label className="flex flex-1 items-center gap-2 px-3 bg-white border border-gray-300 rounded-lg focus-within:border-indigo-600">
          <Search size={18} className="text-gray-500" />
          <input
            type="search"
            aria-label="Search requests"
            placeholder="Search by property, tenant or issue"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 min-w-0 py-2.5 text-sm outline-none"
          />
        </label>
        <select
          aria-label="Filter by priority"
          value={filterUrgency}
          onChange={(e) => setFilterUrgency(e.target.value)}
          className="px-3 py-2.5 bg-white border border-gray-300 rounded-lg text-sm cursor-pointer"
        >
          <option value="all">All priorities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>

      {!error && visibleProperties.length === 0 && (
        <div className="p-12 text-center bg-white border border-gray-200 rounded-xl text-gray-600">
          <Wrench size={36} className="mx-auto mb-3 text-gray-400" />
          <p className="font-medium text-gray-900">
            {allRequests.length === 0 ? "No maintenance requests yet" : "No matching requests"}
          </p>
          <p className="text-sm">
            {allRequests.length === 0
              ? "Requests from your tenants will appear here."
              : "Try a different search or filter."}
          </p>
        </div>
      )}

      {visibleProperties.map(({ propertyId, property, requests }) => (
        <section key={propertyId} className="mb-8">
          <button
            type="button"
            aria-expanded={!collapsed[propertyId]}
            onClick={() => setCollapsed((prev) => ({ ...prev, [propertyId]: !prev[propertyId] }))}
            className="flex items-center w-full gap-3 mb-4 text-left cursor-pointer"
          >
            {property.medias?.[0] && (
              <img src={property.medias[0]} alt="" className="w-14 h-14 object-cover rounded-lg bg-gray-100" />
            )}
            <span className="flex-1 min-w-0">
              <span className="block text-lg font-semibold text-gray-900">{property.title}</span>
              <span className="flex items-center gap-1 text-sm text-gray-600">
                <MapPin size={14} className="shrink-0" /> {property.address}
              </span>
            </span>
            <span className="text-sm text-gray-600 whitespace-nowrap">
              {requests.length} {requests.length === 1 ? "request" : "requests"}
            </span>
            {collapsed[propertyId] ? <ChevronRight size={20} /> : <ChevronDown size={20} />}
          </button>

          {!collapsed[propertyId] && (
            <div className="grid items-start gap-4 lg:grid-cols-2">
              {requests.map((request) => (
                <RequestCard key={request._id} request={request} viewer="landlord" onMessages={updateMessages}>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-gray-100">
                    <ContactDetails
                      name={request.tenant.name}
                      phone={request.tenant.phone}
                      email={request.tenant.email}
                    />
                    <button
                      type="button"
                      onClick={() => openUpdateModal(request)}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 cursor-pointer"
                    >
                      <Edit3 size={14} /> Update
                    </button>
                  </div>
                </RequestCard>
              ))}
            </div>
          )}
        </section>
      ))}

      {selectedRequest && (
        <Modal title="Update request" onClose={closeUpdateModal}>
          <form onSubmit={handleUpdateRequest} className="flex flex-col gap-5">
            <div className="p-3 rounded-lg bg-gray-50 text-sm text-gray-700">
              <p className="font-medium text-gray-900">
                <span className="capitalize">{selectedRequest.category}</span> issue from {selectedRequest.tenant.name}
              </p>
              <p className="line-clamp-3 break-words">{selectedRequest.description}</p>
            </div>

            <ChoiceButtons
              label="Status"
              options={STATUSES}
              value={updateForm.status}
              onChange={(status) => setUpdateForm((prev) => ({ ...prev, status }))}
            />

            <label className="text-sm font-medium text-gray-700">
              Message to tenant (optional)
              <textarea
                rows={4}
                placeholder="For example: a plumber will visit tomorrow at 10 am"
                value={updateForm.message}
                onChange={(e) => setUpdateForm((prev) => ({ ...prev, message: e.target.value }))}
                className="block w-full mt-2 p-3 border border-gray-300 rounded-lg font-normal text-gray-900 focus:outline-2 focus:outline-indigo-600"
              />
            </label>

            {updateError && <p role="alert" className="text-sm text-red-700">{updateError}</p>}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={closeUpdateModal}
                className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updating}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed"
              >
                {updating && <Loader2 size={16} className="animate-spin" />}
                {updating ? "Saving..." : "Save update"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
