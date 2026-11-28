// src/pages/Hardware.jsx
import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  MagnifyingGlass,
  Wrench,
  CheckCircle,
  WarningCircle,
  Printer,
  DotsThreeVertical,
  Trash,
} from "@phosphor-icons/react";

import Dropdown from "../components/ui/Dropdown";
import Sheet from "../components/ui/Sheet";
import ConfirmModal from "../components/ui/ConfirmModal";
import Tooltip from "../components/ui/Tooltip";
import Loader from "../components/ui/Loader";
import { notify } from "../utils/toastController";

import ReportIssueModal from "../components/hardware/ReportIssueModal";
import DiagnoseModal from "../components/hardware/DiagnoseModal";
import ResolveIssueModal from "../components/hardware/ResolveIssueModal";
import { hardwareService } from "../services/hardwareService";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan";

export default function Hardware() {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("devices");
  const [hardwareList, setHardwareList] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedForPrint, setSelectedForPrint] = useState([]);

  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isDiagnoseOpen, setIsDiagnoseOpen] = useState(false);
  const [isResolveOpen, setIsResolveOpen] = useState(false);
  const [deviceToDelete, setDeviceToDelete] = useState(null);

  const [newDevice, setNewDevice] = useState({
    name: "",
    category: "Console",
    station: "Screen 1 (PS5 Arena)",
    serialNumber: "",
    image: "",
  });

  const fetchHardware = useCallback(async () => {
    try {
      setLoading(true);
      const data = await hardwareService.getDevices({
        category: categoryFilter,
        status: statusFilter,
        search: searchTerm,
      });
      setHardwareList(Array.isArray(data) ? data : []);
    } catch (err) {
      notify.error(
        err.response?.data?.message || "Failed to load hardware assets"
      );
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, statusFilter, searchTerm]);

  useEffect(() => {
    const timer = setTimeout(fetchHardware, 200);
    return () => clearTimeout(timer);
  }, [fetchHardware]);

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!newDevice.name || !newDevice.serialNumber) return;

    try {
      const created = await hardwareService.createDevice(newDevice);
      setHardwareList((prev) => [created, ...prev]);
      setIsRegisterOpen(false);
      setNewDevice({
        name: "",
        category: "Console",
        station: "Screen 1 (PS5 Arena)",
        serialNumber: "",
        image: "",
      });
      notify.success(`Registered ${created.name}`);
    } catch (err) {
      notify.error(
        err.response?.data?.message || "Failed to register hardware"
      );
    }
  };

  const handleReportIssue = async (id, issueData) => {
    try {
      const res = await hardwareService.reportIssue(id, issueData);
      setHardwareList((prev) =>
        prev.map((item) =>
          item._id === id
            ? res.hardware || {
                ...item,
                status: "maintenance",
                activeIssue: issueData,
              }
            : item
        )
      );
      notify.error("Device flagged for maintenance");
    } catch (err) {
      notify.error(err.response?.data?.message || "Failed to report issue");
    }
  };

  const handleResolveIssue = async (id, resolutionData) => {
    try {
      const res = await hardwareService.resolveIssue(id, resolutionData);
      setHardwareList((prev) =>
        prev.map((item) =>
          item._id === id
            ? res.hardware || { ...item, status: "active", activeIssue: null }
            : item
        )
      );
      notify.success("Hardware reactivated");
    } catch (err) {
      notify.error(err.response?.data?.message || "Failed to resolve issue");
    }
  };

  const confirmDeleteDevice = async () => {
    if (!deviceToDelete) return;
    try {
      await hardwareService.deleteDevice(deviceToDelete._id);
      setHardwareList((prev) =>
        prev.filter((h) => h._id !== deviceToDelete._id)
      );
      notify.success(`Deleted ${deviceToDelete.name}`);
      setDeviceToDelete(null);
    } catch (err) {
      notify.error(err.response?.data?.message || "Failed to delete hardware");
    }
  };

  const toggleSelectForPrint = (id) => {
    setSelectedForPrint((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedForPrint.length === hardwareList.length) {
      setSelectedForPrint([]);
    } else {
      setSelectedForPrint(hardwareList.map((i) => i._id));
    }
  };

  const activeCount = hardwareList.filter((i) => i.status === "active").length;
  const maintenanceCount = hardwareList.filter(
    (i) => i.status === "maintenance"
  ).length;

  return (
    <div className="space-y-5 font-body text-main sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3.5 border-b border-white/[0.07] pb-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-heading text-xl font-bold tracking-tight text-main sm:text-2xl">
              Hardware &amp; Assets
            </h1>
            <span className="rounded-full border border-white/[0.08] bg-[#0b0e17] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-sub">
              {hardwareList.length}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-sub">
            Consoles, peripherals, maintenance diagnostics, and thermal asset tags.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* iOS Segmented View Switcher */}
          <div className="inline-flex items-center gap-0.5 rounded-xl border border-white/[0.08] bg-[#090c14] p-1">
            {[
              { id: "devices", label: `Inventory (${hardwareList.length})` },
              {
                id: "studio",
                label: `Sticker Studio${
                  selectedForPrint.length > 0
                    ? ` (${selectedForPrint.length})`
                    : ""
                }`,
              },
            ].map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`relative cursor-pointer rounded-lg px-3 py-1 font-mono text-[11px] font-semibold transition-colors ${
                    active ? "text-main" : "text-sub hover:text-main"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="hardwareTabSegment"
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-lg border border-white/[0.1] bg-white/[0.08]"
                    />
                  )}
                  <span className="relative z-10">{t.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setIsRegisterOpen(true)}
            className={`inline-flex h-8.5 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white px-3.5 font-mono text-xs font-bold text-[#05070E] transition-all hover:bg-white/90 active:scale-[0.98] ${FOCUS}`}
          >
            <Plus size={14} weight="bold" aria-hidden="true" />
            <span>Register</span>
          </button>
        </div>
      </div>

      {/* Vercel 1px Hairline Metrics Ledger */}
      <section className="grid grid-cols-3 divide-x divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
        <div className="p-3.5 sm:p-4">
          <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
            Total Assets
          </span>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-main sm:text-2xl">
            {hardwareList.length}
          </p>
        </div>
        <div className="p-3.5 sm:p-4">
          <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
            Active Floor
          </span>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-emerald-400 sm:text-2xl">
            {activeCount}
          </p>
        </div>
        <div className="p-3.5 sm:p-4">
          <span className="font-mono text-[10px] uppercase tracking-wider text-sub">
            Maintenance
          </span>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-amber-400 sm:text-2xl">
            {maintenanceCount}
          </p>
        </div>
      </section>

      {/* Tab A: Devices */}
      {activeTab === "devices" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1">
              <MagnifyingGlass
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sub"
              />
              <input
                type="text"
                placeholder="Search device name, asset tag, or serial..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`h-9.5 w-full rounded-xl border border-white/[0.08] bg-[#0b0e17] pl-9.5 pr-4 text-xs text-main placeholder:text-sub/60 focus:border-white/[0.2] focus:outline-none ${FOCUS}`}
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className={`h-9.5 cursor-pointer rounded-xl border border-white/[0.08] bg-[#0b0e17] px-3 text-xs text-main focus:border-white/[0.2] focus:outline-none ${FOCUS}`}
              >
                <option value="all">All Categories</option>
                <option value="console">Consoles</option>
                <option value="pc setup">PC Setups</option>
                <option value="audio">Audio / IEMs</option>
                <option value="display">Displays</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={`h-9.5 cursor-pointer rounded-xl border border-white/[0.08] bg-[#0b0e17] px-3 text-xs text-main focus:border-white/[0.2] focus:outline-none ${FOCUS}`}
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="maintenance">Maintenance</option>
              </select>
            </div>
          </div>

          {loading ? (
            <Loader
              variant="skeleton-card"
              lines={3}
              text="Loading hardware inventory..."
            />
          ) : hardwareList.length === 0 ? (
            <div className="flex flex-col items-center justify-center space-y-2 rounded-2xl border border-dashed border-white/[0.08] bg-[#0b0e17] p-14 text-center">
              <h3 className="text-sm font-semibold text-main">
                No hardware assets found
              </h3>
              <p className="max-w-xs text-xs text-sub">
                Try adjusting your search or category filters.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {hardwareList.map((item) => (
                <div
                  key={item._id}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] transition-colors hover:border-white/[0.16]"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="rounded-md border border-white/[0.08] bg-[#070910] px-2 py-0.5 font-mono text-[10px] font-bold text-primary-cyan">
                        {item.assetId}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold capitalize ${
                          item.status === "active"
                            ? "bg-emerald-500/12 text-emerald-400"
                            : "bg-amber-500/15 text-amber-300"
                        }`}
                      >
                        <span
                          className={`size-1.5 rounded-full ${
                            item.status === "active"
                              ? "bg-emerald-400"
                              : "bg-amber-400"
                          }`}
                        />
                        {item.status}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="size-14 shrink-0 overflow-hidden rounded-xl border border-white/[0.08] bg-[#070910]">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="size-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="font-mono text-[10px] text-sub">
                          {item.category}
                        </span>
                        <h4 className="truncate text-sm font-semibold text-main">
                          {item.name}
                        </h4>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-sub">
                          {item.station}
                        </p>
                      </div>

                      <Dropdown
                        trigger={
                          <button
                            type="button"
                            className="grid size-7.5 cursor-pointer place-items-center rounded-lg text-sub hover:bg-[#070910] hover:text-main"
                          >
                            <DotsThreeVertical size={16} weight="bold" />
                          </button>
                        }
                        items={[
                          {
                            label: "Self-Diagnose",
                            icon: <Wrench size={14} />,
                            onClick: () => {
                              setSelectedDevice(item);
                              setIsDiagnoseOpen(true);
                            },
                          },
                          {
                            label: "Report Issue",
                            icon: <WarningCircle size={14} />,
                            danger: true,
                            onClick: () => {
                              setSelectedDevice(item);
                              setIsReportOpen(true);
                            },
                          },
                          { type: "divider" },
                          {
                            label: "Remove Device",
                            icon: <Trash size={14} />,
                            danger: true,
                            onClick: () => setDeviceToDelete(item),
                          },
                        ]}
                      />
                    </div>

                    {item.activeIssue && (
                      <div className="space-y-0.5 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] p-2.5 text-[11px]">
                        <span className="font-mono text-[10px] font-bold uppercase text-amber-300">
                          Active Issue
                        </span>
                        <p className="leading-snug text-main">
                          {item.activeIssue.description}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3">
                    <label className="flex cursor-pointer items-center gap-2 font-mono text-[11px] text-sub hover:text-main">
                      <input
                        type="checkbox"
                        checked={selectedForPrint.includes(item._id)}
                        onChange={() => toggleSelectForPrint(item._id)}
                        className="size-3.5 cursor-pointer rounded border-white/[0.2] bg-[#070910] text-primary-cyan focus:ring-0"
                      />
                      Tag
                    </label>

                    {item.status === "maintenance" ? (
                      <Tooltip content="Serviced & ready for station rotation">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDevice(item);
                            setIsResolveOpen(true);
                          }}
                          className="flex cursor-pointer items-center gap-1 font-mono text-xs font-semibold text-emerald-400 hover:underline"
                        >
                          <CheckCircle size={13} aria-hidden="true" />
                          Resolve
                        </button>
                      </Tooltip>
                    ) : (
                      <Tooltip content="Flag a hardware defect or issue">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDevice(item);
                            setIsReportOpen(true);
                          }}
                          className="flex cursor-pointer items-center gap-1 font-mono text-xs font-semibold text-sub transition-colors hover:text-amber-300"
                        >
                          <Wrench size={13} aria-hidden="true" />
                          Flag Issue
                        </button>
                      </Tooltip>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab B: Sticker Studio */}
      {activeTab === "studio" && (
        <div className="space-y-5">
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#0b0e17] p-5 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-semibold text-main">
                Thermal Asset Tag Studio
              </h3>
              <p className="mt-0.5 text-xs text-sub">
                Select devices to preview and batch-print adhesive asset tags.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSelectAll}
                className={`h-8.5 cursor-pointer rounded-xl border border-white/[0.08] bg-[#070910] px-3 font-mono text-xs font-semibold text-sub hover:text-main ${FOCUS}`}
              >
                {selectedForPrint.length === hardwareList.length
                  ? "Deselect All"
                  : "Select All"}
              </button>
              <button
                type="button"
                disabled={selectedForPrint.length === 0}
                onClick={() =>
                  notify.success(
                    `Printing ${selectedForPrint.length} thermal tags...`
                  )
                }
                className={`flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3.5 font-mono text-xs font-bold text-[#05070E] transition-all hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`}
              >
                <Printer size={14} weight="bold" aria-hidden="true" />
                Print ({selectedForPrint.length})
              </button>
            </div>
          </div>

          {selectedForPrint.length === 0 ? (
            <div className="flex flex-col items-center justify-center space-y-2 rounded-2xl border border-dashed border-white/[0.08] bg-[#0b0e17] p-14 text-center">
              <h3 className="text-sm font-semibold text-main">
                No assets selected for printing
              </h3>
              <p className="max-w-xs text-xs text-sub">
                Check "Tag" on any device card or click "Select All" above.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {selectedForPrint.map((id) => {
                const item = hardwareList.find((h) => h._id === id);
                if (!item) return null;

                return (
                  <div
                    key={item._id}
                    className="relative flex flex-col justify-between space-y-4 overflow-hidden rounded-xl border border-dashed border-zinc-400 bg-white p-5 font-mono text-zinc-900 shadow-md"
                  >
                    <div className="flex items-start justify-between border-b border-zinc-200 pb-3">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                          THE GRID GAMING LOUNGE
                        </span>
                        <h4 className="text-base font-bold tracking-tight text-zinc-900">
                          {item.assetId}
                        </h4>
                      </div>
                      <span className="rounded bg-zinc-100 px-2 py-0.5 text-[10px] font-bold uppercase text-zinc-700">
                        {item.category}
                      </span>
                    </div>

                    <div className="space-y-1 text-xs">
                      <p className="truncate font-bold text-zinc-800">
                        {item.name}
                      </p>
                      <p className="truncate text-[11px] text-zinc-600">
                        Station: {item.station}
                      </p>
                      <p className="text-[10px] text-zinc-500">
                        S/N: {item.serialNumber}
                      </p>
                    </div>

                    <div className="flex flex-col items-center justify-center space-y-1 border-t border-zinc-200 pt-2">
                      <div className="flex h-10 w-full items-center justify-center bg-zinc-900 font-mono text-xs font-bold tracking-[6px] text-white">
                        ||| | |||| || |
                      </div>
                      <span className="text-[9px] tracking-wider text-zinc-500">
                        PROPERTY OF THE GRID
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Register Hardware Sheet */}
      <Sheet
        isOpen={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
        title="Register Hardware"
        description="Add a new device or asset to lounge inventory."
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setIsRegisterOpen(false)}
              className="h-10 cursor-pointer rounded-xl border border-white/[0.08] bg-[#070910] px-4 font-mono text-xs font-semibold text-main hover:border-white/[0.18]"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="register-hardware-form"
              className="h-10 cursor-pointer rounded-xl bg-white px-5 font-mono text-xs font-bold text-[#05070E] hover:bg-white/90"
            >
              Save Hardware
            </button>
          </div>
        }
      >
        <form
          id="register-hardware-form"
          onSubmit={handleRegisterSubmit}
          className="space-y-4 font-body text-xs"
        >
          <div>
            <label className="mb-1.5 block text-xs font-medium text-main">
              Device Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g., PlayStation 5 Console #2"
              value={newDevice.name}
              onChange={(e) =>
                setNewDevice({ ...newDevice, name: e.target.value })
              }
              className="h-10 w-full rounded-xl border border-white/[0.08] bg-[#070910] px-3.5 text-main placeholder:text-sub/50 focus:border-white/[0.2] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-main">
                Category
              </label>
              <select
                value={newDevice.category}
                onChange={(e) =>
                  setNewDevice({ ...newDevice, category: e.target.value })
                }
                className="h-10 w-full rounded-xl border border-white/[0.08] bg-[#070910] px-3.5 text-main focus:border-white/[0.2] focus:outline-none"
              >
                <option value="Console">Console</option>
                <option value="PC Setup">PC Setup</option>
                <option value="Audio">Audio / IEM</option>
                <option value="Display">Display</option>
                <option value="Peripheral">Peripheral / Controller</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-main">
                Station Assignment
              </label>
              <input
                type="text"
                placeholder="e.g., Screen 2"
                value={newDevice.station}
                onChange={(e) =>
                  setNewDevice({ ...newDevice, station: e.target.value })
                }
                className="h-10 w-full rounded-xl border border-white/[0.08] bg-[#070910] px-3.5 text-main placeholder:text-sub/50 focus:border-white/[0.2] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-main">
              Serial Number *
            </label>
            <input
              type="text"
              required
              placeholder="e.g., PS5-8839-2049-X"
              value={newDevice.serialNumber}
              onChange={(e) =>
                setNewDevice({ ...newDevice, serialNumber: e.target.value })
              }
              className="h-10 w-full rounded-xl border border-white/[0.08] bg-[#070910] px-3.5 font-mono text-main placeholder:text-sub/50 focus:border-white/[0.2] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-main">
              Image URL{" "}
              <span className="font-normal text-sub">(optional)</span>
            </label>
            <input
              type="url"
              placeholder="https://..."
              value={newDevice.image}
              onChange={(e) =>
                setNewDevice({ ...newDevice, image: e.target.value })
              }
              className="h-10 w-full rounded-xl border border-white/[0.08] bg-[#070910] px-3.5 text-main placeholder:text-sub/50 focus:border-white/[0.2] focus:outline-none"
            />
          </div>
        </form>
      </Sheet>

      <ConfirmModal
        isOpen={!!deviceToDelete}
        onClose={() => setDeviceToDelete(null)}
        onConfirm={confirmDeleteDevice}
        title="Delete Hardware Asset"
        message={`Permanently remove ${deviceToDelete?.name} (${deviceToDelete?.assetId})? This action cannot be undone.`}
        confirmText="Delete Asset"
        cancelText="Cancel"
        danger={true}
      />

      <ReportIssueModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        device={selectedDevice}
        onReportIssue={handleReportIssue}
      />

      <DiagnoseModal
        isOpen={isDiagnoseOpen}
        onClose={() => setIsDiagnoseOpen(false)}
        device={selectedDevice}
        onCompleteDiagnosis={(id) => {
          const device = hardwareList.find((h) => h._id === id);
          if (device) {
            setSelectedDevice(device);
            setIsResolveOpen(true);
          }
        }}
      />

      <ResolveIssueModal
        isOpen={isResolveOpen}
        onClose={() => setIsResolveOpen(false)}
        device={selectedDevice}
        onResolveIssue={handleResolveIssue}
      />
    </div>
  );
}
