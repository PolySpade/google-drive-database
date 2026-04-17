"use client";

import { useState, useMemo } from "react";
import Badge from "@/components/ui/Badge";
import type { Post } from "@/types";

const PLATFORM_COLORS: Record<string, { color: string; colorLight: string }> = {
  TikTok: { color: "#1A1916", colorLight: "#F0F0EE" },
  Instagram: { color: "#8B2020", colorLight: "#FAEBEB" },
  Facebook: { color: "#1A4A7A", colorLight: "#EAF0F8" },
  "Shopee Feed": { color: "#A0622A", colorLight: "#FBF0E6" },
  "YouTube Shorts": { color: "#8B2020", colorLight: "#FAEBEB" },
};

const STATUS_DOT: Record<string, string> = {
  Draft: "bg-blue",
  Scheduled: "bg-amber",
  Published: "bg-accent",
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface PostCalendarProps {
  data: (Post & { _brandName: string })[];
  onEdit: (post: Post) => void;
  onMediaOpen: (post: Post) => void;
  getBrandColor: (brandId: string) => { color: string; colorLight: string };
}

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfWeek(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

function formatMonthYear(year: number, month: number) {
  return new Date(year, month).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

function toDateKey(date: string | null): string | null {
  if (!date) return null;
  // Handle YYYY-MM-DDTHH:mm and YYYY-MM-DD
  const datePart = date.split("T")[0];
  const d = new Date(datePart + "T00:00:00");
  if (isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatTime(dt: string | null): string | null {
  if (!dt || !dt.includes("T")) return null;
  const time = dt.split("T")[1];
  if (!time) return null;
  const [h, m] = time.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, "0")} ${ampm}`;
}

export default function PostCalendar({
  data,
  onEdit,
  onMediaOpen,
  getBrandColor,
}: PostCalendarProps) {
  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  // Group posts by date
  const postsByDate = useMemo(() => {
    const map: Record<string, (Post & { _brandName: string })[]> = {};
    for (const post of data) {
      const key = toDateKey(post.scheduled_at);
      if (key) {
        if (!map[key]) map[key] = [];
        map[key].push(post);
      }
    }
    return map;
  }, [data]);

  // Unscheduled posts
  const unscheduled = useMemo(
    () => data.filter((p) => !p.scheduled_at),
    [data]
  );

  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDay = getFirstDayOfWeek(currentYear, currentMonth);

  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const goToPrev = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
    setSelectedDay(null);
  };

  const goToNext = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
    setSelectedDay(null);
  };

  const goToToday = () => {
    setCurrentYear(today.getFullYear());
    setCurrentMonth(today.getMonth());
    setSelectedDay(null);
  };

  // Build calendar grid
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  // Pad to complete last row
  while (cells.length % 7 !== 0) cells.push(null);

  const selectedPosts = selectedDay ? postsByDate[selectedDay] || [] : [];

  return (
    <div className="px-6 pb-6">
      {/* Month navigation */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <h2 className="font-serif text-lg font-semibold text-text">
            {formatMonthYear(currentYear, currentMonth)}
          </h2>
          <button
            onClick={goToToday}
            className="text-[10px] font-medium uppercase tracking-wider text-accent hover:text-accent/80 bg-accent-light px-2.5 py-1 rounded-full"
          >
            Today
          </button>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={goToPrev}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-muted hover:text-text hover:bg-bg transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M10 12L6 8L10 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <button
            onClick={goToNext}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-muted hover:text-text hover:bg-bg transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 mb-3">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-blue" />
          <span className="text-[10px] text-muted">Draft</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-amber" />
          <span className="text-[10px] text-muted">Scheduled</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-accent" />
          <span className="text-[10px] text-muted">Published</span>
        </div>
      </div>

      <div className="flex gap-6">
        {/* Calendar grid */}
        <div className="flex-1">
          <div className="bg-surface border border-border rounded-xl overflow-hidden">
            {/* Weekday headers */}
            <div className="grid grid-cols-7 border-b border-border">
              {WEEKDAYS.map((d) => (
                <div
                  key={d}
                  className="px-2 py-2 text-center text-[10px] font-medium text-hint uppercase tracking-wider"
                >
                  {d}
                </div>
              ))}
            </div>

            {/* Day cells */}
            <div className="grid grid-cols-7">
              {cells.map((day, i) => {
                if (day === null) {
                  return (
                    <div
                      key={`empty-${i}`}
                      className="min-h-[100px] border-b border-r border-border bg-bg/50 last:border-r-0"
                    />
                  );
                }

                const dateKey = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                const dayPosts = postsByDate[dateKey] || [];
                const isToday = dateKey === todayKey;
                const isSelected = dateKey === selectedDay;

                return (
                  <button
                    key={dateKey}
                    onClick={() => setSelectedDay(isSelected ? null : dateKey)}
                    className={`min-h-[100px] border-b border-r border-border p-1.5 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-accent-light"
                        : "hover:bg-bg/80"
                    }`}
                  >
                    {/* Day number */}
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={`text-xs font-medium w-6 h-6 flex items-center justify-center rounded-full ${
                          isToday
                            ? "bg-accent text-white"
                            : "text-text"
                        }`}
                      >
                        {day}
                      </span>
                      {dayPosts.length > 0 && (
                        <span className="text-[10px] text-muted font-mono">
                          {dayPosts.length}
                        </span>
                      )}
                    </div>

                    {/* Post indicators */}
                    <div className="flex flex-col gap-0.5">
                      {dayPosts.slice(0, 3).map((post) => {
                        const statusDot = STATUS_DOT[post.status] || "bg-hint";
                        const firstPlatform = post.platforms[0];
                        const pc = PLATFORM_COLORS[firstPlatform] || {
                          color: "#888",
                          colorLight: "#f5f5f5",
                        };
                        return (
                          <div
                            key={post.id}
                            className="flex items-center gap-1 px-1 py-0.5 rounded text-[9px] truncate"
                            style={{ backgroundColor: pc.colorLight }}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusDot}`}
                            />
                            <span
                              className="truncate font-medium"
                              style={{ color: pc.color }}
                            >
                              {formatTime(post.scheduled_at) && (
                                <span className="opacity-70">{formatTime(post.scheduled_at)} </span>
                              )}
                              {post.platforms.length > 1
                                ? `${firstPlatform} +${post.platforms.length - 1}`
                                : firstPlatform}
                            </span>
                          </div>
                        );
                      })}
                      {dayPosts.length > 3 && (
                        <span className="text-[9px] text-hint px-1">
                          +{dayPosts.length - 3} more
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Side panel: selected day detail or unscheduled */}
        <div className="w-72 shrink-0">
          {selectedDay ? (
            <div className="bg-surface border border-border rounded-xl p-4">
              <h3 className="text-sm font-semibold text-text mb-3">
                {new Date(selectedDay + "T00:00:00").toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "short",
                  day: "numeric",
                })}
              </h3>
              {selectedPosts.length === 0 ? (
                <p className="text-xs text-hint">No posts on this day.</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {selectedPosts.map((post) => {
                    const brandColor = getBrandColor(post.brand_id);
                    return (
                      <div
                        key={post.id}
                        className="border border-border rounded-lg p-3 hover:border-border-mid transition-colors"
                      >
                        {/* Platform + status row */}
                        <div className="flex flex-wrap items-center gap-1 mb-2">
                          {post.platforms.map((pl) => {
                            const pc = PLATFORM_COLORS[pl] || { color: "#888", colorLight: "#f5f5f5" };
                            return (
                              <Badge
                                key={pl}
                                label={pl}
                                variant="brand"
                                color={pc.color}
                                colorLight={pc.colorLight}
                              />
                            );
                          })}
                          <Badge label={post.status} />
                        </div>

                        {/* Time */}
                        {formatTime(post.scheduled_at) && (
                          <p className="text-[10px] font-mono text-muted mb-1.5">
                            {formatTime(post.scheduled_at)}
                          </p>
                        )}

                        {/* Caption */}
                        <p className="text-xs text-text line-clamp-2 mb-2">
                          {post.caption || (
                            <span className="text-hint">No caption</span>
                          )}
                        </p>

                        {/* Brand */}
                        {post._brandName && (
                          <div className="mb-2">
                            <Badge
                              label={post._brandName}
                              variant="brand"
                              color={brandColor.color}
                              colorLight={brandColor.colorLight}
                            />
                          </div>
                        )}

                        {/* Thumbnail */}
                        {post.media?.[0]?.drive_file_id && (
                          <img
                            src={`/api/drive/thumb/${post.media[0].drive_file_id}`}
                            alt=""
                            className="w-full h-20 object-cover rounded-md mb-2"
                          />
                        )}

                        {/* Actions */}
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => onEdit(post)}
                            className="text-[10px] text-accent hover:text-accent/80 font-medium"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => onMediaOpen(post)}
                            className="text-[10px] text-muted hover:text-text font-medium"
                          >
                            Media
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-surface border border-border rounded-xl p-4">
              <h3 className="text-sm font-semibold text-text mb-1">
                Unscheduled
              </h3>
              <p className="text-[10px] text-hint mb-3">
                {unscheduled.length} post{unscheduled.length !== 1 ? "s" : ""}{" "}
                without a date
              </p>
              {unscheduled.length === 0 ? (
                <p className="text-xs text-hint">All posts are scheduled.</p>
              ) : (
                <div className="flex flex-col gap-1.5 max-h-[500px] overflow-y-auto">
                  {unscheduled.map((post) => (
                    <button
                      key={post.id}
                      onClick={() => onEdit(post)}
                      className="flex items-center gap-2 p-2 rounded-lg border border-border hover:border-border-mid text-left transition-colors"
                    >
                      <div className="flex gap-1 shrink-0">
                        {post.platforms.map((pl) => {
                          const pc = PLATFORM_COLORS[pl] || { color: "#888", colorLight: "#f5f5f5" };
                          return (
                            <Badge
                              key={pl}
                              label={pl}
                              variant="brand"
                              color={pc.color}
                              colorLight={pc.colorLight}
                            />
                          );
                        })}
                      </div>
                      <span className="text-xs text-text truncate flex-1">
                        {post.caption
                          ? post.caption.slice(0, 30) +
                            (post.caption.length > 30 ? "..." : "")
                          : "No caption"}
                      </span>
                      <Badge label={post.status} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
