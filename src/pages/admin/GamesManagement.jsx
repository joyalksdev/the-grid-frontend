// src/pages/admin/GamesManagement.jsx
import { useState, useEffect, useMemo } from "react";
import {
  GameController,
  Plus,
  Monitor,
  Trash,
  PencilSimple,
  MagnifyingGlass,
  ArrowsLeftRight,
  Star,
  Eye,
  EyeSlash,
  Users,
  Funnel,
  CaretDown,
  Check,
  X,
} from "@phosphor-icons/react";
import { gameService } from "../../services/gameService";
import { screenService } from "../../services/screenService";
import { notify } from "../../utils/toastController";
import Loader from "../../components/ui/Loader";
import ConfirmModal from "../../components/ui/ConfirmModal";
import Dropdown from "../../components/ui/Dropdown";
import GameFormSheet from "../../components/games/GameFormSheet";
import { EMPTY_GAME_FORM, getModeLabel } from "../../constants/games";
import api from "../../services/api";

const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan";
const ICON_BTN =
  "size-7 rounded-lg bg-black/70 backdrop-blur-md text-white flex items-center justify-center transition-colors cursor-pointer";

const idOf = (ref) => ref?._id || ref;

function parseGenres(genreStr) {
  if (!genreStr) return [];
  return String(genreStr)
    .split(",")
    .map((g) => g.trim().replace(/\.+$/, "").trim())
    .filter(Boolean);
}

function gameToForm(game) {
  return {
    ...EMPTY_GAME_FORM,
    title: game.title || "",
    genre: game.genre || "",
    description: game.description || "",
    platform: game.platform || "PS5",
    supportedModes: game.supportedModes?.length ? game.supportedModes : ["Single"],
    recommendedMode: game.recommendedMode || game.supportedModes?.[0] || "Single",
    minPlayers: game.minPlayers || 1,
    maxPlayers: game.maxPlayers || 1,
    availableScreens: (game.availableScreens || []).map(idOf),
    assignedHardware: (game.assignedHardware || []).map(idOf),
    isFeatured: Boolean(game.isFeatured),
    isActive: game.isActive !== false,
    thumbnailPreview: game.thumbnail?.url || "",
    coverPreview: game.cover?.url || game.coverUrl || "",
  };
}

export default function GamesManagement() {
  const [games, setGames] = useState([]);
  const [screens, setScreens] = useState([]);
  const [hardwareList, setHardwareList] = useState([]);
  const [loading, setLoading] = useState(true);

  // View & filters
  const [viewMode, setViewMode] = useState("store"); // "store" | "admin_columns"
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("all");
  const [selectedScreen, setSelectedScreen] = useState("all");

  // Form sheet
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingGame, setEditingGame] = useState(null);
  const [form, setForm] = useState(EMPTY_GAME_FORM);
  const [submitting, setSubmitting] = useState(false);

  // Delete
  const [gameToDelete, setGameToDelete] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      gameService.getGames(),
      screenService.getScreens().catch(() => []),
      api.get("/hardware").then((res) => res.data).catch(() => []),
    ])
      .then(([gamesData, screensData, hardwareData]) => {
        if (!active) return;
        setGames(Array.isArray(gamesData) ? gamesData : []);
        setScreens(Array.isArray(screensData) ? screensData : []);
        setHardwareList(Array.isArray(hardwareData) ? hardwareData : []);
      })
      .catch(() => {
        if (active) notify.error("Failed to load game catalog");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Replace a single game in local state (avoids refetching everything)
  const upsertLocal = (saved) =>
    setGames((prev) => {
      const exists = prev.some((g) => g._id === saved._id);
      return exists ? prev.map((g) => (g._id === saved._id ? saved : g)) : [...prev, saved];
    });

  const genres = useMemo(() => {
    const map = new Map();
    games.forEach((g) => {
      parseGenres(g.genre).forEach((tag) => {
        const key = tag.toLowerCase();
        if (!map.has(key)) map.set(key, tag);
      });
    });
    const sorted = Array.from(map.values()).sort((a, b) => a.localeCompare(b));
    return ["all", ...sorted];
  }, [games]);

  const filteredGames = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return games.filter((g) => {
      const tags = parseGenres(g.genre);
      const matchQuery =
        g.title.toLowerCase().includes(q) ||
        tags.some((t) => t.toLowerCase().includes(q));
      const matchGenre =
        selectedGenre === "all" ||
        tags.some((t) => t.toLowerCase() === selectedGenre.toLowerCase());
      const matchScreen =
        selectedScreen === "all" ||
        (g.availableScreens || []).some(
          (s) => String(idOf(s)) === String(selectedScreen)
        );
      return matchQuery && matchGenre && matchScreen;
    });
  }, [games, searchQuery, selectedGenre, selectedScreen]);

  const genreDropdownItems = useMemo(() => {
    return genres.map((genre) => ({
      label: genre === "all" ? "All Genres" : genre,
      icon:
        selectedGenre.toLowerCase() === genre.toLowerCase() ? (
          <Check size={14} weight="bold" className="text-primary-cyan" />
        ) : null,
      onClick: () => setSelectedGenre(genre),
    }));
  }, [genres, selectedGenre]);

  const activeScreenLabel = useMemo(() => {
    if (selectedScreen === "all") return "All Screens";
    const found = screens.find((s) => String(s._id) === String(selectedScreen));
    return found?.name || "Station";
  }, [selectedScreen, screens]);

  const screenDropdownItems = useMemo(() => {
    const allItem = {
      label: "All Screens",
      icon:
        selectedScreen === "all" ? (
          <Check size={14} weight="bold" className="text-primary-cyan" />
        ) : null,
      onClick: () => setSelectedScreen("all"),
    };
    const items = screens.map((s) => ({
      label: s.name || "Station",
      icon:
        String(selectedScreen) === String(s._id) ? (
          <Check size={14} weight="bold" className="text-primary-cyan" />
        ) : null,
      onClick: () => setSelectedScreen(s._id),
    }));
    return [allItem, ...items];
  }, [screens, selectedScreen]);

  /* ---------------- form handlers ---------------- */

  const openCreate = () => {
    setEditingGame(null);
    setForm(EMPTY_GAME_FORM);
    setIsFormOpen(true);
  };

  const openEdit = (game) => {
    setEditingGame(game);
    setForm(gameToForm(game));
    setIsFormOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.title.trim() || !form.genre.trim()) {
      notify.error("Please fill in game title and genre");
      return;
    }
    if (!editingGame && (!form.thumbnailFile || !form.coverFile)) {
      notify.error("Please upload both a thumbnail and a cover image");
      return;
    }

    setSubmitting(true);
    try {
      const saved = editingGame
        ? await gameService.updateGame(editingGame._id, form)
        : await gameService.createGame(form);

      upsertLocal(saved);
      notify.success(editingGame ? "Game updated" : "Game added to catalog");
      setIsFormOpen(false);
    } catch (error) {
      notify.error(error.response?.data?.error || "Failed to save game");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (game) => {
    try {
      const saved = await gameService.patchGame(game._id, { isActive: !game.isActive });
      upsertLocal(saved);
      notify.success(saved.isActive ? `${game.title} is now live` : `${game.title} hidden`);
    } catch {
      notify.error("Failed to update visibility");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!gameToDelete) return;
    try {
      await gameService.deleteGame(gameToDelete);
      setGames((prev) => prev.filter((g) => g._id !== gameToDelete));
      notify.success("Game removed from catalog");
    } catch {
      notify.error("Failed to delete game");
    } finally {
      setGameToDelete(null);
    }
  };

  /* ---------------- station matrix ---------------- */

  const handleDragStart = (e, gameId) => e.dataTransfer.setData("gameId", gameId);

  const handleDropOnScreen = async (e, screenId) => {
    e.preventDefault();
    const game = games.find((g) => g._id === e.dataTransfer.getData("gameId"));
    if (!game) return;

    const current = (game.availableScreens || []).map(idOf);
    if (current.includes(screenId)) return;

    try {
      const saved = await gameService.patchGame(game._id, {
        availableScreens: [...current, screenId],
      });
      upsertLocal(saved);
      notify.success(`Assigned ${game.title} to station`);
    } catch {
      notify.error("Failed to update screen assignment");
    }
  };

  const handleRemoveFromScreen = async (game, screenId) => {
    const updated = (game.availableScreens || []).map(idOf).filter((id) => id !== screenId);
    try {
      const saved = await gameService.patchGame(game._id, { availableScreens: updated });
      upsertLocal(saved);
      notify.success("Unassigned game from station");
    } catch {
      notify.error("Failed to update screen assignment");
    }
  };

  /* ---------------- render ---------------- */

  return (
    <div className="space-y-5 font-body text-main sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3.5 border-b border-white/[0.07] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-heading text-xl font-bold tracking-tight text-main sm:text-2xl">
              Games Catalog
            </h1>
            <span className="rounded-full border border-white/[0.08] bg-[#0b0e17] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-sub">
              {games.length}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-sub">
            Manage titles, supported modes, and station assignments.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-xl border border-white/[0.08] bg-[#090c14] p-1">
            {[
              { key: "store", label: "Catalog", icon: GameController },
              {
                key: "admin_columns",
                label: "Station Matrix",
                icon: ArrowsLeftRight,
              },
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setViewMode(key)}
                className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                  viewMode === key
                    ? "border border-white/[0.1] bg-white/[0.08] text-main"
                    : "text-sub hover:text-main"
                }`}
              >
                <Icon
                  size={13}
                  className={viewMode === key ? "text-primary-cyan" : ""}
                />{" "}
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={openCreate}
            className={`flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3.5 font-mono text-xs font-bold text-[#05070E] transition-all hover:bg-white/90 active:scale-[0.98] ${FOCUS}`}
          >
            <Plus size={14} weight="bold" /> Add Game
          </button>
        </div>
      </div>

      {/* Search & filters */}
      {viewMode === "store" && (
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <MagnifyingGlass
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sub"
            />
            <input
              type="search"
              placeholder="Search games or genres..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`h-10 w-full rounded-xl border border-white/[0.08] bg-[#0b0e17] pl-10 pr-9 text-base text-main placeholder:text-sub/55 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] transition-colors hover:border-white/[0.15] focus:border-primary-cyan/60 focus:outline-none sm:text-xs ${FOCUS}`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className={`absolute right-2.5 top-1/2 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-sub transition-colors hover:bg-white/[0.06] hover:text-main ${FOCUS}`}
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <Dropdown
              align="left"
              className="w-full sm:w-auto"
              trigger={
                <button
                  type="button"
                  className={`flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors active:scale-[0.98] sm:w-auto ${FOCUS} ${
                    selectedScreen === "all"
                      ? "border-white/[0.08] bg-[#0b0e17] text-sub hover:border-white/[0.16] hover:text-main"
                      : "border-primary-cyan/35 bg-primary-cyan/10 text-primary-cyan"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <Monitor size={14} aria-hidden="true" className="shrink-0" />
                    <span className="truncate">{activeScreenLabel}</span>
                  </span>
                  <CaretDown size={12} aria-hidden="true" className="shrink-0" />
                </button>
              }
              items={screenDropdownItems}
            />

            <Dropdown
              align="right"
              className="w-full sm:w-auto"
              trigger={
                <button
                  type="button"
                  className={`flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors active:scale-[0.98] sm:w-auto ${FOCUS} ${
                    selectedGenre === "all"
                      ? "border-white/[0.08] bg-[#0b0e17] text-sub hover:border-white/[0.16] hover:text-main"
                      : "border-primary-cyan/35 bg-primary-cyan/10 text-primary-cyan"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <Funnel size={14} aria-hidden="true" className="shrink-0" />
                    <span className="truncate">
                      {selectedGenre === "all" ? "All Genres" : selectedGenre}
                    </span>
                  </span>
                  <CaretDown size={12} aria-hidden="true" className="shrink-0" />
                </button>
              }
              items={genreDropdownItems}
            />
          </div>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <Loader
          variant="skeleton-games"
          lines={10}
          text="Loading game catalog..."
        />
      ) : viewMode === "store" ? (
        filteredGames.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.1] bg-[#0b0e17]/50 p-12 text-center">
            <GameController size={32} weight="duotone" className="mb-2 text-sub" />
            <h3 className="font-heading text-sm font-bold text-main">
              {games.length === 0 ? "No games yet" : "No games found"}
            </h3>
            <p className="mt-0.5 text-xs text-sub">
              {games.length === 0
                ? "Add your first game with a thumbnail and cover image."
                : "Try adjusting your search or filter."}
            </p>
            {games.length === 0 && (
              <button
                type="button"
                onClick={openCreate}
                className="mt-4 flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-4 py-2 font-mono text-xs font-bold text-[#05070E] transition-colors hover:bg-white/90"
              >
                <Plus size={14} weight="bold" /> Add Game
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {filteredGames.map((game) => {
              const coverSrc = game.cover?.url || game.coverUrl || game.thumbnail?.url;
              const inactive = game.isActive === false;

              return (
                <article
                  key={game._id}
                  className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-[#0b0e17] shadow-[0_12px_30px_rgba(0,0,0,0.45),inset_0_1px_0_0_rgba(255,255,255,0.06)] transition-colors duration-200 ${
                    game.isFeatured
                      ? "border-amber-400/35 hover:border-amber-400/65"
                      : "border-white/[0.08] hover:border-white/[0.2]"
                  }`}
                >
                  {/* Clean Full-Bleed 3:4 Cover Art (no noisy stickers over artwork) */}
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#070910]">
                    {coverSrc ? (
                      <img
                        src={coverSrc}
                        alt={game.title}
                        loading="lazy"
                        className={`h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] ${
                          inactive ? "opacity-45 grayscale" : ""
                        }`}
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-[#070910] p-4 text-center">
                        <GameController size={30} weight="duotone" className="mb-2 text-sub/50" />
                        <span className="text-xs font-semibold text-sub">{game.title}</span>
                        <span className="mt-1 font-mono text-[10px] text-occupied">Missing artwork</span>
                      </div>
                    )}

                    {/* Subtle legibility fade into card footer */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0b0e17] via-[#0b0e17]/40 to-transparent"
                    />

                    {/* Hidden status badge only when unpublished */}
                    {inactive && (
                      <span className="absolute left-2.5 top-2.5 rounded-md border border-occupied/40 bg-[#05070E]/85 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-occupied backdrop-blur-md">
                        Hidden
                      </span>
                    )}

                    {/* Action buttons (compact frosted dock; reveal on hover on desktop) */}
                    <div className="absolute right-2 top-2 flex flex-col gap-1 transition-opacity duration-150 sm:opacity-0 sm:group-hover:opacity-100">
                      <button
                        type="button"
                        title="Edit"
                        onClick={() => openEdit(game)}
                        className={`${ICON_BTN} hover:bg-primary-cyan hover:text-[#05070E]`}
                      >
                        <PencilSimple size={13} />
                      </button>
                      <button
                        type="button"
                        title={inactive ? "Show on website" : "Hide from website"}
                        onClick={() => handleToggleActive(game)}
                        className={`${ICON_BTN} hover:bg-amber-400 hover:text-[#05070E]`}
                      >
                        {inactive ? <Eye size={13} /> : <EyeSlash size={13} />}
                      </button>
                      <button
                        type="button"
                        title="Delete"
                        onClick={() => setGameToDelete(game._id)}
                        className={`${ICON_BTN} hover:bg-occupied hover:text-white`}
                      >
                        <Trash size={13} />
                      </button>
                    </div>
                  </div>

                  {/* Clean Metadata Footer */}
                  <div className="flex flex-1 flex-col gap-2.5 p-3">
                    <div>
                      <div className="flex items-center justify-between gap-1.5">
                        <h3 className="flex min-w-0 items-center gap-1 font-heading text-[13px] font-bold tracking-tight text-main">
                          {game.isFeatured && (
                            <Star
                              size={12}
                              weight="fill"
                              aria-label="Featured"
                              className="shrink-0 text-amber-400"
                            />
                          )}
                          <span className="truncate">{game.title}</span>
                        </h3>
                        <span className="shrink-0 rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-sub">
                          {game.platform || "PS5"}
                        </span>
                      </div>

                      <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-sub">
                        <span className="truncate">
                          {parseGenres(game.genre).slice(0, 2).join(" · ") || "General"}
                        </span>
                        <span aria-hidden="true" className="shrink-0 text-white/20">
                          /
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] tabular-nums">
                          <Users size={10} aria-hidden="true" />
                          {game.minPlayers === game.maxPlayers
                            ? `${game.maxPlayers || 1}P`
                            : `${game.minPlayers}-${game.maxPlayers}P`}
                        </span>
                      </p>
                    </div>

                    {game.supportedModes?.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {game.supportedModes.map((m) => (
                          <span
                            key={m}
                            className={`rounded-md px-1.5 py-0.5 font-mono text-[9px] font-semibold ${
                              m === game.recommendedMode
                                ? "bg-primary-cyan/12 text-primary-cyan"
                                : "bg-white/[0.04] text-sub"
                            }`}
                          >
                            {getModeLabel(m)}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="mt-auto flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-white/[0.06] pt-2">
                      {game.availableScreens?.length > 0 ? (
                        game.availableScreens.map((s) => (
                          <span
                            key={idOf(s)}
                            className="inline-flex items-center gap-1 font-mono text-[10px] font-medium text-main/85"
                          >
                            <span
                              aria-hidden="true"
                              className="size-1 rounded-full bg-available"
                            />
                            {s.name || "Station"}
                          </span>
                        ))
                      ) : (
                        <span className="font-mono text-[10px] text-sub/60">
                          Unassigned
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : (
        /* Station Matrix */
        <div className="space-y-4">
          <div className="bg-primary-cyan/10 border border-primary-cyan/30 p-3 rounded-2xl flex items-center justify-between text-xs text-primary-cyan font-mono">
            <span>Drag games from the library into a station column to assign them.</span>
            <span className="font-bold">Matrix Edit Active</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 items-start">
            <div className="bg-card-panel border border-border-divider rounded-2xl p-4 space-y-3 min-h-[400px]">
              <h3 className="text-xs font-bold text-main uppercase tracking-wider flex items-center gap-1.5">
                <GameController size={14} className="text-primary-cyan" /> Library ({games.length})
              </h3>

              <div className="space-y-2 max-h-[500px] overflow-y-auto no-scrollbar pr-1">
                {games.map((game) => (
                  <div
                    key={game._id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, game._id)}
                    className="flex items-center gap-2.5 p-2 rounded-xl bg-app-bg border border-border-divider cursor-grab active:cursor-grabbing hover:border-primary-cyan/50 transition-all shadow-sm"
                  >
                    <div className="size-9 shrink-0 overflow-hidden rounded-lg bg-card-panel">
                      {game.thumbnail?.url || game.cover?.url ? (
                        <img
                          src={game.thumbnail?.url || game.cover?.url}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <GameController size={16} className="m-auto mt-2.5 text-sub/50" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-main truncate">{game.title}</p>
                      <p className="text-[10px] text-sub truncate">{game.genre}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {screens.map((screen) => {
                const assignedGames = games.filter((g) =>
                  g.availableScreens?.some((s) => idOf(s) === screen._id)
                );

                return (
                  <div
                    key={screen._id}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => handleDropOnScreen(e, screen._id)}
                    className="bg-card-panel border border-border-divider rounded-2xl p-4 flex flex-col justify-between min-h-[400px] transition-all hover:border-primary-cyan/40"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-border-divider pb-3">
                        <div className="flex items-center gap-2">
                          <Monitor size={16} className="text-primary-cyan" />
                          <h3 className="text-sm font-bold text-main">{screen.name}</h3>
                        </div>
                        <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-primary-cyan/10 text-primary-cyan">
                          {assignedGames.length} games
                        </span>
                      </div>

                      <div className="space-y-2 min-h-[250px]">
                        {assignedGames.length === 0 ? (
                          <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-border-divider/60 text-center p-4">
                            <p className="text-[11px] text-sub italic">
                              Drop games here to assign to {screen.name}
                            </p>
                          </div>
                        ) : (
                          assignedGames.map((game) => (
                            <div
                              key={game._id}
                              className="flex items-center justify-between p-2.5 rounded-xl bg-app-bg border border-border-divider shadow-sm group"
                            >
                              <span className="text-xs font-bold text-main truncate pr-2">
                                {game.title}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveFromScreen(game, screen._id)}
                                className="text-rose-400 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity p-1 cursor-pointer"
                                title="Remove from station"
                              >
                                <Trash size={13} />
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-border-divider/50 text-center font-mono text-[10px] text-sub uppercase tracking-wider">
                      {screen.type || "Station"} • Active
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <GameFormSheet
        isOpen={isFormOpen}
        onClose={() => !submitting && setIsFormOpen(false)}
        onSubmit={handleSubmit}
        isEditing={Boolean(editingGame)}
        submitting={submitting}
        form={form}
        setForm={setForm}
        screens={screens}
        hardwareList={hardwareList}
      />

      <ConfirmModal
        isOpen={Boolean(gameToDelete)}
        onClose={() => setGameToDelete(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Game from Catalog"
        message="This removes the game and deletes its thumbnail and cover from Cloudinary. This can't be undone."
        confirmText="Delete"
        danger={true}
      />
    </div>
  );
}
