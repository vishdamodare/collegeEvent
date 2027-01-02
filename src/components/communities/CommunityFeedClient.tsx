"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { formatEventDateShort } from "@/lib/date-ist";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  Bookmark,
  Calendar,
  ExternalLink,
  Flag,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  MessageSquare,
  Pencil,
  Pin,
  Plus,
  Send,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { CommunityMemberRole, CommunityPostType } from "@prisma/client";
import { cn } from "@/utils/cn";
import {
  canModerateCommunity,
  canPostInCommunity,
  canPublishAnnouncement,
  COMMUNITY_POST_TYPE_META,
} from "@/lib/communities";
import {
  createCommunityComment,
  createCommunityPost,
  deleteCommunityComment,
  deleteCommunityPost,
  listCommunityPosts,
  reportCommunityContent,
  togglePinPost,
  togglePostBookmark,
  togglePostReaction,
  updateCommunityPost,
  voteInPoll,
} from "@/actions/community-engagement";
import { uploadImage } from "@/lib/uploadImage";

export type FeedPost = Awaited<ReturnType<typeof listCommunityPosts>>["posts"][number];

interface CommunityEventLite {
  id: string;
  title: string;
  slug: string;
  date: Date;
}

interface CommunityFeedClientProps {
  communityId: string;
  communitySlug: string;
  initialPosts: FeedPost[];
  viewerRole: CommunityMemberRole | null;
  currentUserId: string | null;
  communityEvents: CommunityEventLite[];
}

export function CommunityFeedClient({
  communityId,
  communitySlug,
  initialPosts,
  viewerRole,
  currentUserId,
  communityEvents,
}: CommunityFeedClientProps) {
  const [posts, setPosts] = useState<FeedPost[]>(initialPosts);
  const [activeType, setActiveType] = useState<CommunityPostType | "ALL" | "BOOKMARKED">("ALL");
  const [isPending, startTransition] = useTransition();

  // Composer state
  const [composerOpen, setComposerOpen] = useState(false);
  const [postType, setPostType] = useState<CommunityPostType>("DISCUSSION");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [resourceUrl, setResourceUrl] = useState("");
  const [linkedEventId, setLinkedEventId] = useState("");
  const [pollOptions, setPollOptions] = useState<string[]>(["", ""]);
  const [uploading, setUploading] = useState(false);

  const canPost = canPostInCommunity(viewerRole);
  const canAnnounce = canPublishAnnouncement(viewerRole);
  const canModerate = canModerateCommunity(viewerRole);

  const reloadFeed = (nextType: typeof activeType = activeType) => {
    startTransition(async () => {
      const res = await listCommunityPosts(communityId, {
        type: nextType === "BOOKMARKED" ? "ALL" : nextType,
        bookmarkedOnly: nextType === "BOOKMARKED",
      });
      setPosts(res.posts);
    });
  };

  const handleFilterChange = (nextType: typeof activeType) => {
    setActiveType(nextType);
    reloadFeed(nextType);
  };

  const handleImageUpload = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImage(file, "communities");
      setMediaUrl(url);
      toast.success("Image attached.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await createCommunityPost({
        communityId,
        type: postType,
        title,
        content,
        mediaUrl: mediaUrl || null,
        resourceUrl: resourceUrl || null,
        linkedEventId: linkedEventId || null,
        pollQuestion: postType === "POLL" ? title : null,
        pollOptions: postType === "POLL" ? pollOptions.filter((o) => o.trim()) : undefined,
      });

      if ("error" in res && res.error) {
        toast.error(res.error);
        return;
      }

      toast.success("Post published!");
      setTitle("");
      setContent("");
      setMediaUrl("");
      setResourceUrl("");
      setLinkedEventId("");
      setPollOptions(["", ""]);
      setComposerOpen(false);
      reloadFeed();
    });
  };

  return (
    <div className="max-w-[700px] space-y-5">
      {/* Filter Chips + New Post Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 overflow-x-auto sm:flex-wrap pb-0.5 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {(
            [
              ["ALL", "All"],
              ["ANNOUNCEMENT", "Announcements"],
              ["DISCUSSION", "Discussions"],
              ["QUESTION", "Questions"],
              ["POLL", "Polls"],
              ["RESOURCE", "Resources"],
              ["EVENT_PROMOTION", "Events"],
              ...(currentUserId ? [["BOOKMARKED", "Saved"] as const] : []),
            ] satisfies readonly (readonly [CommunityPostType | "ALL" | "BOOKMARKED", string])[]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => handleFilterChange(key)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-[12.5px] font-semibold whitespace-nowrap transition-colors cursor-pointer",
                activeType === key
                  ? "bg-[#8B5CF6]/20 text-[#A78BFA]"
                  : "text-[var(--color-text-faint)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-card)]"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {canPost && (
          <button
            type="button"
            onClick={() => setComposerOpen((v) => !v)}
            className="h-10 px-4 rounded-full bg-[var(--color-lime)] text-[#0B0B08] text-[13px] font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
          >
            {composerOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {composerOpen ? "Close" : "New Post"}
          </button>
        )}
      </div>

      {/* Post Composer */}
      {composerOpen && canPost && (
        <form
          onSubmit={handleCreatePost}
          className="rounded-3xl bg-[var(--color-card)] border border-[#8B5CF6]/40 p-5 space-y-4"
        >
          <div className="flex flex-wrap gap-2">
            {(Object.keys(COMMUNITY_POST_TYPE_META) as CommunityPostType[])
              .filter((t) => (t === "ANNOUNCEMENT" ? canAnnounce : true))
              .map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setPostType(t)}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-[12px] font-semibold border cursor-pointer transition-colors",
                    postType === t
                      ? "bg-[var(--color-text-main)] text-[var(--color-background)] border-transparent"
                      : "bg-[var(--color-bg-elevated)] border-[var(--color-border)] text-[var(--color-text-muted)]"
                  )}
                >
                  {COMMUNITY_POST_TYPE_META[t].label}
                </button>
              ))}
          </div>

          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              postType === "POLL"
                ? "Ask a poll question..."
                : postType === "QUESTION"
                  ? "What's your question?"
                  : "Post title..."
            }
            className="w-full h-11 px-4 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[14.5px] font-semibold focus:border-[#8B5CF6] focus:outline-none"
          />

          <textarea
            rows={3}
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Share details, context, or thoughts with the community..."
            className="w-full p-3.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[14px] focus:border-[#8B5CF6] focus:outline-none"
          />

          {postType === "POLL" && (
            <div className="space-y-2 p-3.5 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)]">
              <div className="text-[12px] font-bold uppercase tracking-wider text-[var(--color-text-faint)]">
                Poll Options (2–6)
              </div>
              {pollOptions.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) =>
                      setPollOptions((prev) =>
                        prev.map((item, i) => (i === idx ? e.target.value : item))
                      )
                    }
                    placeholder={`Option ${idx + 1}`}
                    className="flex-1 h-9 px-3 rounded-lg bg-[var(--color-card)] border border-[var(--color-border)] text-[13px]"
                  />
                  {pollOptions.length > 2 && (
                    <button
                      type="button"
                      onClick={() =>
                        setPollOptions((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-[var(--color-text-faint)] hover:text-[var(--color-coral)] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
              {pollOptions.length < 6 && (
                <button
                  type="button"
                  onClick={() => setPollOptions((prev) => [...prev, ""])}
                  className="text-[12.5px] font-semibold text-[#A78BFA] hover:underline cursor-pointer"
                >
                  + Add Option
                </button>
              )}
            </div>
          )}

          {postType === "RESOURCE" && (
            <input
              type="url"
              value={resourceUrl}
              onChange={(e) => setResourceUrl(e.target.value)}
              placeholder="Resource link (https://...)"
              className="w-full h-10 px-3.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13px]"
            />
          )}

          {postType === "EVENT_PROMOTION" && (
            <select
              value={linkedEventId}
              onChange={(e) => setLinkedEventId(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13px]"
            >
              <option value="">Select a linked community event (optional)</option>
              {communityEvents.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title}
                </option>
              ))}
            </select>
          )}

          {mediaUrl && (
            <div className="relative w-fit">
              <img
                src={mediaUrl}
                alt="Attachment preview"
                className="max-h-44 rounded-xl border border-[var(--color-border)] object-cover"
              />
              <button
                type="button"
                onClick={() => setMediaUrl("")}
                className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[12.5px] font-semibold cursor-pointer">
              <ImageIcon className="w-4 h-4 text-[#A78BFA]" />
              {uploading ? "Uploading..." : "Attach Image"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={uploading}
                onChange={(e) => handleImageUpload(e.target.files?.[0])}
              />
            </label>

            <button
              type="submit"
              disabled={isPending}
              className="h-10 px-5 rounded-full bg-[var(--color-lime)] text-[#0B0B08] text-[13px] font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              {isPending ? "Publishing..." : "Publish"}
            </button>
          </div>
        </form>
      )}

      {/* Feed List */}
      {posts.length === 0 ? (
        <div className="rounded-3xl bg-[var(--color-card)] border border-[var(--color-border)] p-10 text-center">
          <MessageSquare className="w-9 h-9 mx-auto text-[var(--color-text-faint)] mb-3" />
          <h3 className="text-[17px] font-bold text-[var(--color-text-main)]">
            No posts here yet
          </h3>
          <p className="mt-1 text-[13.5px] text-[var(--color-text-muted)]">
            {canPost
              ? "Start the conversation by publishing the first post!"
              : "Join this community to participate in discussions, polls, and announcements."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post, idx) => (
            <PostCard
              key={post.id}
              post={post}
              index={idx}
              communityId={communityId}
              communitySlug={communitySlug}
              currentUserId={currentUserId}
              canPost={canPost}
              canModerate={canModerate}
              onChanged={() => reloadFeed()}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function PostCard({
  post,
  index,
  communityId,
  communitySlug,
  currentUserId,
  canPost,
  canModerate,
  onChanged,
}: {
  post: FeedPost;
  index: number;
  communityId: string;
  communitySlug: string;
  currentUserId: string | null;
  canPost: boolean;
  canModerate: boolean;
  onChanged: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [replyToId, setReplyToId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(post.title);
  const [editContent, setEditContent] = useState(post.content);
  const [reporting, setReporting] = useState(false);
  const [reportReason, setReportReason] = useState("Spam or inappropriate");

  const [reaction, setReaction] = useState<string | null>(post.viewerReaction);
  const [reactionCount, setReactionCount] = useState(post.reactionCount);
  const [bookmarked, setBookmarked] = useState(post.isBookmarked);
  const [selectedOption, setSelectedOption] = useState<string | null>(
    post.viewerPollOptionId
  );

  const isAuthor = currentUserId === post.authorId;
  const avatar = post.author.studentProfile?.profileImage || post.author.image;

  const handleReact = (emoji: string) => {
    if (!currentUserId) {
      toast.error("Please log in to react.");
      return;
    }
    const prev = reaction;
    if (prev === emoji) {
      setReaction(null);
      setReactionCount((c) => Math.max(0, c - 1));
    } else if (!prev) {
      setReaction(emoji);
      setReactionCount((c) => c + 1);
    } else {
      setReaction(emoji);
    }

    startTransition(async () => {
      const res = await togglePostReaction(post.id, emoji);
      if ("error" in res && res.error) {
        setReaction(prev);
        toast.error(res.error);
      }
    });
  };

  const handleBookmark = () => {
    if (!currentUserId) {
      toast.error("Please log in to bookmark.");
      return;
    }
    startTransition(async () => {
      const res = await togglePostBookmark(post.id);
      if ("error" in res && res.error) toast.error(res.error);
      else {
        setBookmarked(!!res.bookmarked);
        toast.success(res.bookmarked ? "Saved to bookmarks" : "Removed from bookmarks");
      }
    });
  };

  const handleVote = (optionId: string) => {
    if (!post.poll) return;
    if (!canPost) {
      toast.error("Join the community to vote.");
      return;
    }
    setSelectedOption(optionId);
    startTransition(async () => {
      const res = await voteInPoll(post.poll!.id, optionId);
      if ("error" in res && res.error) toast.error(res.error);
      else onChanged();
    });
  };

  const handleComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    startTransition(async () => {
      const res = await createCommunityComment({
        postId: post.id,
        parentId: replyToId,
        content: commentText,
      });
      if ("error" in res && res.error) toast.error(res.error);
      else {
        setCommentText("");
        setReplyToId(null);
        onChanged();
      }
    });
  };

  const handleSaveEdit = () => {
    startTransition(async () => {
      const res = await updateCommunityPost(post.id, {
        title: editTitle,
        content: editContent,
        resourceUrl: post.resourceUrl,
      });
      if ("error" in res && res.error) toast.error(res.error);
      else {
        setEditing(false);
        toast.success("Post updated.");
        onChanged();
      }
    });
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/communities/${communitySlug}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Community link copied!");
    } catch {
      toast.info(url);
    }
  };

  const totalPollVotes =
    post.poll?.options.reduce((sum, opt) => sum + opt.voteCount, 0) ?? 0;

  const topComments = post.comments.filter((c) => !c.parentId);
  const repliesByParent = new Map<string, typeof post.comments>();
  for (const c of post.comments) {
    if (c.parentId) {
      const arr = repliesByParent.get(c.parentId) ?? [];
      arr.push(c);
      repliesByParent.set(c.parentId, arr);
    }
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: Math.min(index * 0.04, 0.24) }}
      className={cn(
        "rounded-3xl bg-[var(--color-card)] border p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#8B5CF6]/45 hover:shadow-[0_14px_34px_-18px_rgba(139,92,246,0.35)]",
        post.isPinned ? "border-[#8B5CF6]/55" : "border-[var(--color-border)]"
      )}
    >
      {/* Top Meta Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {avatar ? (
            <img
              src={avatar}
              alt={post.author.name}
              className="w-10 h-10 rounded-full object-cover shrink-0 border border-[var(--color-border)]"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-[#8B5CF6]/20 text-[#A78BFA] font-bold text-[14px] flex items-center justify-center shrink-0">
              {post.author.name[0]?.toUpperCase() ?? "U"}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[14px] font-bold text-[var(--color-text-main)] truncate">
                {post.author.name}
              </span>
              {post.authorRole !== "MEMBER" && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#8B5CF6]/15 text-[#A78BFA]">
                  {post.authorRole}
                </span>
              )}
              <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[var(--color-text-muted)]">
                {COMMUNITY_POST_TYPE_META[post.type].shortLabel}
              </span>
              {post.isPinned && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[var(--color-butter)]/15 text-[var(--color-butter)]">
                  <Pin className="w-3 h-3" /> Pinned
                </span>
              )}
            </div>
            <div className="text-[12px] text-[var(--color-text-faint)] mt-0.5">
              {formatEventDateShort(post.createdAt)}
              {post.isEdited ? " · Edited" : ""}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {canModerate && (
            <button
              type="button"
              title={post.isPinned ? "Unpin post" : "Pin post"}
              onClick={() =>
                startTransition(async () => {
                  const res = await togglePinPost(post.id);
                  if ("error" in res && res.error) toast.error(res.error);
                  else onChanged();
                })
              }
              className="p-2 rounded-xl hover:bg-[var(--color-bg-elevated)] text-[var(--color-text-faint)] hover:text-[var(--color-text-main)] cursor-pointer"
            >
              <Pin className="w-4 h-4" />
            </button>
          )}
          {isAuthor && (
            <button
              type="button"
              title="Edit post"
              onClick={() => setEditing((v) => !v)}
              className="p-2 rounded-xl hover:bg-[var(--color-bg-elevated)] text-[var(--color-text-faint)] hover:text-[var(--color-text-main)] cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
            </button>
          )}
          {(isAuthor || canModerate) && (
            <button
              type="button"
              title="Delete post"
              onClick={() =>
                startTransition(async () => {
                  const res = await deleteCommunityPost(post.id);
                  if ("error" in res && res.error) toast.error(res.error);
                  else {
                    toast.success("Post deleted.");
                    onChanged();
                  }
                })
              }
              className="p-2 rounded-xl hover:bg-[var(--color-bg-elevated)] text-[var(--color-text-faint)] hover:text-[var(--color-coral)] cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Content / Edit Form */}
      {editing ? (
        <div className="mt-4 space-y-3">
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            className="w-full h-10 px-3.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[14px] font-semibold"
          />
          <textarea
            rows={3}
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            className="w-full p-3 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13.5px]"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSaveEdit}
              disabled={isPending}
              className="px-4 py-1.5 rounded-full bg-[var(--color-lime)] text-[#0B0B08] text-[12.5px] font-bold cursor-pointer"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-4 py-1.5 rounded-full bg-[var(--color-bg-elevated)] text-[12.5px] font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3.5 space-y-3">
          <h3 className="text-[17px] sm:text-[18px] font-bold text-[var(--color-text-main)] leading-snug">
            {post.title}
          </h3>
          <p className="text-[14px] text-[var(--color-text-muted)] whitespace-pre-line leading-relaxed">
            {post.content}
          </p>

          {post.mediaUrl && (
            <div className="relative w-full h-[260px] sm:h-[360px] rounded-2xl overflow-hidden border border-[var(--color-border)] bg-[var(--color-bg-elevated)]">
              <Image
                src={post.mediaUrl}
                alt={post.title}
                fill
                sizes="(max-width: 768px) 100vw, 720px"
                className="object-cover"
              />
            </div>
          )}

          {post.resourceUrl && (
            <a
              href={post.resourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] hover:border-[#8B5CF6] transition-colors"
            >
              <span className="text-[13px] font-semibold text-[#A78BFA] truncate">
                {post.resourceUrl}
              </span>
              <ExternalLink className="w-4 h-4 shrink-0 text-[var(--color-text-faint)]" />
            </a>
          )}

          {post.linkedEvent && (
            <Link
              href={`/events/${post.linkedEvent.slug}`}
              className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] hover:border-[var(--color-lime)] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[var(--color-lime)]/15 text-[var(--color-lime)] flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[13.5px] font-bold text-[var(--color-text-main)] truncate">
                    {post.linkedEvent.title}
                  </div>
                  <div className="text-[12px] text-[var(--color-text-faint)] truncate">
                    {formatEventDateShort(post.linkedEvent.date)}
                    {" "}
                    · {post.linkedEvent.location}
                  </div>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-[var(--color-lime)] text-[#0B0B08] text-[11.5px] font-bold shrink-0">
                View Event
              </span>
            </Link>
          )}

          {post.poll && (
            <div className="p-4 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] space-y-2.5">
              <div className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-[#A78BFA]">
                <BarChart3 className="w-3.5 h-3.5" /> Poll · {totalPollVotes} votes
              </div>
              {post.poll.options.map((opt) => {
                const pct =
                  totalPollVotes > 0 ? Math.round((opt.voteCount / totalPollVotes) * 100) : 0;
                const picked = selectedOption === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleVote(opt.id)}
                    className={cn(
                      "w-full relative overflow-hidden rounded-xl border p-3 text-left transition-colors cursor-pointer",
                      picked
                        ? "border-[#8B5CF6] bg-[#8B5CF6]/10"
                        : "border-[var(--color-border)] bg-[var(--color-card)] hover:border-[var(--color-border-bright)]"
                    )}
                  >
                    <div
                      className="absolute inset-y-0 left-0 bg-[#8B5CF6]/20 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                    <div className="relative z-10 flex items-center justify-between gap-2 text-[13.5px]">
                      <span className="font-semibold text-[var(--color-text-main)]">
                        {opt.text}
                      </span>
                      <span className="text-[12px] font-bold text-[var(--color-text-muted)]">
                        {pct}% ({opt.voteCount})
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Instagram / X-inspired Action Bar */}
      <div className="mt-4 pt-3 border-t border-[var(--color-border)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => handleReact("LIKE")}
            aria-label={reaction ? "Unlike post" : "Like post"}
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[13px] font-medium transition-all cursor-pointer active:scale-95",
              reaction
                ? "text-rose-500 bg-rose-500/10"
                : "text-[var(--color-text-muted)] hover:text-rose-500 hover:bg-rose-500/10"
            )}
          >
            <motion.span
              key={reaction ? "liked" : "unliked"}
              initial={{ scale: 0.8 }}
              animate={{ scale: reaction ? [1, 1.35, 1] : 1 }}
              transition={{ duration: 0.25 }}
              className="inline-flex"
            >
              <Heart className={cn("w-[18px] h-[18px]", reaction && "fill-rose-500")} />
            </motion.span>
            <span>{reactionCount}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowComments((v) => !v)}
            aria-label="Toggle comments"
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[13px] font-medium transition-colors cursor-pointer",
              showComments
                ? "text-[#A78BFA] bg-[#8B5CF6]/10"
                : "text-[var(--color-text-muted)] hover:text-[#A78BFA] hover:bg-[#8B5CF6]/10"
            )}
          >
            <MessageCircle className="w-[18px] h-[18px]" />
            <span>{post.commentCount}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share post"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[13px] text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-bg-elevated)] transition-colors cursor-pointer"
          >
            <Share2 className="w-[17px] h-[17px]" />
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleBookmark}
            aria-label={bookmarked ? "Remove bookmark" : "Save post"}
            className={cn(
              "p-2 rounded-full transition-colors cursor-pointer",
              bookmarked
                ? "text-[var(--color-lime)] bg-[var(--color-lime)]/10"
                : "text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-bg-elevated)]"
            )}
          >
            <Bookmark className={cn("w-[18px] h-[18px]", bookmarked && "fill-current")} />
          </button>

          {currentUserId && (
            <button
              type="button"
              onClick={() => setReporting((v) => !v)}
              aria-label="Report post"
              className="p-2 rounded-full text-[var(--color-text-faint)] hover:text-[var(--color-coral)] hover:bg-[var(--color-coral)]/10 transition-colors cursor-pointer"
            >
              <Flag className="w-[16px] h-[16px]" />
            </button>
          )}
        </div>
      </div>

      {/* Report Drawer */}
      {reporting && (
        <div className="mt-3 p-3 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-coral)]/30 flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder="Reason for reporting"
            className="flex-1 h-9 px-3 rounded-lg bg-[var(--color-card)] border border-[var(--color-border)] text-[12.5px]"
          />
          <button
            type="button"
            onClick={() =>
              startTransition(async () => {
                const res = await reportCommunityContent({
                  communityId,
                  postId: post.id,
                  reason: reportReason,
                });
                if ("error" in res && res.error) toast.error(res.error);
                else {
                  toast.success("Report submitted to community moderators.");
                  setReporting(false);
                }
              })
            }
            className="px-4 h-9 rounded-lg bg-[var(--color-coral)] text-white text-[12.5px] font-bold cursor-pointer"
          >
            Submit Report
          </button>
        </div>
      )}

      {/* Comments Section */}
      <AnimatePresence initial={false}>
      {showComments && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.22 }}
          className="overflow-hidden mt-4 pt-4 border-t border-[var(--color-border)] space-y-4"
        >
          {canPost && (
            <form onSubmit={handleComment} className="flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={replyToId ? "Write a reply..." : "Write a comment..."}
                className="flex-1 h-10 px-3.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13.5px]"
              />
              {replyToId && (
                <button
                  type="button"
                  onClick={() => setReplyToId(null)}
                  className="px-2.5 text-[12px] text-[var(--color-text-faint)] cursor-pointer"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={isPending}
                className="px-4 h-10 rounded-xl bg-[var(--color-lime)] text-[#0B0B08] text-[13px] font-bold cursor-pointer"
              >
                Reply
              </button>
            </form>
          )}

          {topComments.length === 0 ? (
            <p className="text-[13px] text-[var(--color-text-faint)]">No comments yet.</p>
          ) : (
            <div className="space-y-3">
              {topComments.map((c) => {
                const replies = repliesByParent.get(c.id) ?? [];
                return (
                  <div key={c.id} className="space-y-2">
                    <div className="p-3 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-bold text-[var(--color-text-main)]">
                          {c.author.name}
                        </span>
                        <div className="flex items-center gap-2">
                          {canPost && (
                            <button
                              type="button"
                              onClick={() => setReplyToId(c.id)}
                              className="text-[11.5px] font-semibold text-[#A78BFA] hover:underline cursor-pointer"
                            >
                              Reply
                            </button>
                          )}
                          {(c.authorId === currentUserId || canModerate) && (
                            <button
                              type="button"
                              onClick={() =>
                                startTransition(async () => {
                                  const res = await deleteCommunityComment(c.id);
                                  if ("error" in res && res.error) toast.error(res.error);
                                  else onChanged();
                                })
                              }
                              className="text-[11.5px] text-[var(--color-text-faint)] hover:text-[var(--color-coral)] cursor-pointer"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="mt-1 text-[13.5px] text-[var(--color-text-muted)]">
                        {c.content}
                      </p>
                    </div>

                    {replies.length > 0 && (
                      <div className="pl-5 space-y-2 border-l-2 border-[var(--color-border)] ml-3">
                        {replies.map((r) => (
                          <div
                            key={r.id}
                            className="p-2.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)]"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[12.5px] font-bold text-[var(--color-text-main)]">
                                {r.author.name}
                              </span>
                              {(r.authorId === currentUserId || canModerate) && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    startTransition(async () => {
                                      const res = await deleteCommunityComment(r.id);
                                      if ("error" in res && res.error) toast.error(res.error);
                                      else onChanged();
                                    })
                                  }
                                  className="text-[11px] text-[var(--color-text-faint)] hover:text-[var(--color-coral)] cursor-pointer"
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                            <p className="mt-1 text-[13px] text-[var(--color-text-muted)]">
                              {r.content}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      )}
      </AnimatePresence>
    </motion.article>
  );
}
