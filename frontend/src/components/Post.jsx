import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { axiosInstance } from "../lib/axios";
import toast from "react-hot-toast";
import { Link, useParams } from "react-router-dom";
import { Loader, MessageCircle, Send, Share2, ThumbsUp, Trash2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

import PostAction from "./PostAction";

const URL_PATTERN =
	/((?:https?:\/\/|www\.)[^\s]+|(?:[a-z\d](?:[a-z\d-]*[a-z\d])?\.)+[a-z]{2,}(?:\/[^\s]*)?)/gi;

const renderPostContent = (content, postUrl) =>
	content.split(URL_PATTERN).map((part, index, parts) => {
		if (!part) return null;

		const isUrl = index % 2 === 1;
		if (!isUrl || parts[index - 1]?.endsWith("@")) {
			return (
				<Link key={index} to={postUrl} className='text-neutral no-underline'>
					{part}
				</Link>
			);
		}

		const trailingPunctuation = part.match(/[.,!?;:)\]}]+$/)?.[0] || "";
		const url = part.slice(0, part.length - trailingPunctuation.length);

		try {
			const href = /^https?:\/\//i.test(url) ? url : `https://${url}`;
			const parsedUrl = new URL(href);
			if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
				throw new Error("Unsupported URL protocol");
			}

			return (
				<span key={index}>
					<a
						href={parsedUrl.href}
						target='_blank'
						rel='noopener noreferrer'
						className='break-all text-primary underline hover:opacity-80'
					>
						{url}
					</a>
					{trailingPunctuation}
				</span>
			);
		} catch {
			return (
				<Link key={index} to={postUrl} className='text-neutral no-underline'>
					{part}
				</Link>
			);
		}
	});

const Post = ({ post }) => {
	const { postId } = useParams();

	const { data: authUser } = useQuery({ queryKey: ["authUser"] });
	const [showComments, setShowComments] = useState(false);
	const [newComment, setNewComment] = useState("");
	const [comments, setComments] = useState(post.comments || []);
	const isOwner = authUser._id === post.author._id;
	const isLiked = post.likes.includes(authUser._id);

	const queryClient = useQueryClient();

	const { mutate: deletePost, isPending: isDeletingPost } = useMutation({
		mutationFn: async () => {
			await axiosInstance.delete(`/posts/delete/${post._id}`);
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["posts"] });
			toast.success("Post deleted successfully");
		},
		onError: (error) => {
			toast.error(error.message);
		},
	});

	const { mutate: createComment, isPending: isAddingComment } = useMutation({
		mutationFn: async (newComment) => {
			await axiosInstance.post(`/posts/${post._id}/comment`, { content: newComment });
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["posts"] });
			queryClient.invalidateQueries({ queryKey: ["post", post._id] });
			toast.success("Comment added successfully");
		},
		onError: (err) => {
			toast.error(err.response.data.message || "Failed to add comment");
		},
	});

	const { mutate: likePost, isPending: isLikingPost } = useMutation({
		mutationFn: async () => {
			await axiosInstance.post(`/posts/${post._id}/like`);
		},
		onMutate: async () => {
			const postQueryKey = ["post", postId];
			await Promise.all([
				queryClient.cancelQueries({ queryKey: ["posts"] }),
				queryClient.cancelQueries({ queryKey: postQueryKey }),
			]);

			const previousPosts = queryClient.getQueryData(["posts"]);
			const previousPost = queryClient.getQueryData(postQueryKey);
			const updateLikes = (cachedPost) => {
				if (!cachedPost || cachedPost._id !== post._id) return cachedPost;

				const hasLiked = cachedPost.likes.includes(authUser._id);
				return {
					...cachedPost,
					likes: hasLiked
						? cachedPost.likes.filter((userId) => userId !== authUser._id)
						: [...cachedPost.likes, authUser._id],
				};
			};

			queryClient.setQueryData(["posts"], (cachedPosts) =>
				Array.isArray(cachedPosts) ? cachedPosts.map(updateLikes) : cachedPosts
			);
			queryClient.setQueryData(postQueryKey, (cachedPost) =>
				cachedPost?.data
					? { ...cachedPost, data: updateLikes(cachedPost.data) }
					: cachedPost
			);

			return { previousPosts, previousPost, postQueryKey };
		},
		onError: (error, _variables, context) => {
			const previousFeedPost = context?.previousPosts?.find((cachedPost) => cachedPost._id === post._id);
			if (previousFeedPost) {
				queryClient.setQueryData(["posts"], (cachedPosts) =>
					Array.isArray(cachedPosts)
						? cachedPosts.map((cachedPost) =>
								cachedPost._id === post._id
									? { ...cachedPost, likes: previousFeedPost.likes }
									: cachedPost
							)
						: cachedPosts
				);
			}
			if (context?.previousPost?.data) {
				queryClient.setQueryData(context.postQueryKey, (cachedPost) =>
					cachedPost?.data
						? { ...cachedPost, data: { ...cachedPost.data, likes: context.previousPost.data.likes } }
						: cachedPost
				);
			}
			toast.error(error.response?.data?.message || "Failed to update like");
		},
		onSettled: (_data, _error, _variables, context) => {
			queryClient.invalidateQueries({ queryKey: ["posts"] });
			queryClient.invalidateQueries({ queryKey: context?.postQueryKey || ["post", postId] });
		},
	});

	const handleDeletePost = () => {
		if (!window.confirm("Are you sure you want to delete this post?")) return;
		deletePost();
	};

	const handleLikePost = async () => {
		if (isLikingPost) return;
		likePost();
	};

	const handleSharePost = async () => {
		const postUrl = `${window.location.origin}/post/${post._id}`;

		try {
			if (!navigator.clipboard?.writeText) {
				throw new Error("Sharing is not supported by this browser");
			}

			await navigator.clipboard.writeText(postUrl);
			toast.success("Link Copied!!");
		} catch (error) {
			if (error.name !== "AbortError") {
				toast.error(error.message || "Failed to share post");
			}
		}
	};

	const handleAddComment = async (e) => {
		e.preventDefault();
		if (newComment.trim()) {
			createComment(newComment);
			setNewComment("");
			setComments([
				...comments,
				{
					content: newComment,
					user: {
						_id: authUser._id,
						name: authUser.name,
						profilePicture: authUser.profilePicture,
					},
					createdAt: new Date(),
				},
			]);
		}
	};

	const handleCommentKeyDown = (e) => {
		if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
			e.preventDefault();
			if (!isAddingComment) e.currentTarget.form?.requestSubmit();
		}
	};

	return (
		<div className='bg-secondary rounded-lg shadow mb-4'>
			<div className='p-4'>
				<div className='flex items-center justify-between mb-4'>
					<div className='flex items-center'>
						<Link to={`/profile/${post?.author?.username}`}>
							<img
								src={post.author.profilePicture || "/avatar.png"}
								alt={post.author.name}
								className='size-10 rounded-full mr-3'
							/>
						</Link>

						<div>
							<Link to={`/profile/${post?.author?.username}`}>
								<h3 className='font-semibold'>{post.author.name}</h3>
							</Link>
							<p className='text-xs text-info'>{post.author.headline}</p>
							<p className='text-xs text-info'>
								{formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
							</p>
						</div>
					</div>
					{isOwner && (
						<button onClick={handleDeletePost} className='text-red-500 hover:text-red-700'>
							{isDeletingPost ? <Loader size={18} className='animate-spin' /> : <Trash2 size={18} />}
						</button>
					)}
				</div>
				<p className='mb-4 break-words whitespace-pre-wrap'>
					{renderPostContent(post.content, `/post/${post._id}`)}
				</p>
				{post.image && (
					<Link to={`/post/${post._id}`} className='mb-4 block'>
						<img
							src={post.image}
							alt='Post content'
							loading='lazy'
							className='max-h-[500px] w-full rounded-lg bg-base-100 object-contain'
						/>
					</Link>
				)}

				<div className='flex justify-between text-info'>
					<PostAction
						icon={<ThumbsUp size={18} className={isLiked ? "text-blue-500  fill-blue-300" : ""} />}
						text={`Like (${post.likes.length})`}
						onClick={handleLikePost}
						disabled={isLikingPost}
					/>

					<PostAction
						icon={<MessageCircle size={18} />}
						text={`Comment (${comments.length})`}
						onClick={() => setShowComments(!showComments)}
					/>
					<PostAction icon={<Share2 size={18} />} text='Share' onClick={handleSharePost} />
				</div>
			</div>

			{showComments && (
				<div className='px-4 pb-4'>
					<div className='mb-4 max-h-60 overflow-y-auto'>
						{comments.map((comment) => (
							<div key={comment._id} className='mb-2 bg-base-100 p-2 rounded flex items-start'>
								<img
									src={comment.user.profilePicture || "/avatar.png"}
									alt={comment.user.name}
									className='w-8 h-8 rounded-full mr-2 flex-shrink-0'
								/>
								<div className='flex-grow'>
									<div className='flex items-center mb-1'>
										<span className='font-semibold mr-2'>{comment.user.name}</span>
										<span className='text-xs text-info'>
											{formatDistanceToNow(new Date(comment.createdAt))}
										</span>
									</div>
									<p>{comment.content}</p>
								</div>
							</div>
						))}
					</div>

					<form onSubmit={handleAddComment} className='flex items-center'>
						<input
							type='text'
							value={newComment}
							onChange={(e) => setNewComment(e.target.value)}
							onKeyDown={handleCommentKeyDown}
							placeholder='Add a comment...'
							className='flex-grow p-2 rounded-l-full bg-base-100 focus:outline-none focus:ring-2 focus:ring-primary'
						/>

						<button
							type='submit'
							className='bg-primary text-white p-2 rounded-r-full hover:bg-primary-dark transition duration-300'
							disabled={isAddingComment}
						>
							{isAddingComment ? <Loader size={18} className='animate-spin' /> : <Send size={18} />}
						</button>
					</form>
				</div>
			)}
		</div>
	);
};
export default Post;
