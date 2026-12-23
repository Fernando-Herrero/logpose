import { useDeletePostMutation } from '@/features/posts/api/use-posts';
import { PostCard } from '@/features/posts/ui/post-card.component';
import { useSearchPosts } from '@/features/search/api/use-search';
import { SearchResults } from '@/features/search/ui/search-results.component';

export function SearchPostList({ search }: { search: string }) {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useSearchPosts(search);
  const deletePost = useDeletePostMutation();
  const posts = data.pages.flatMap(page => page.posts);

  return (
    <SearchResults
      search={search}
      isEmpty={posts.length === 0}
      hasNextPage={hasNextPage}
      isFetchingNextPage={isFetchingNextPage}
      fetchNextPage={fetchNextPage}
    >
      {posts.map(post => (
        <li key={post._id}>
          <PostCard
            post={post}
            onDeletePost={postId => deletePost.mutate(postId)}
            isDeleting={
              deletePost.isPending && deletePost.variables === post._id
            }
          />
        </li>
      ))}
    </SearchResults>
  );
}
