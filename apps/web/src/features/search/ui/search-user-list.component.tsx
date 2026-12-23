import { useSearchUsers } from '@/features/search/api/use-search';
import { SearchResults } from '@/features/search/ui/search-results.component';
import { SearchUserItem } from '@/features/search/ui/search-user-item.component';

export function SearchUserList({ search }: { search: string }) {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useSearchUsers(search);
  const users = data.pages.flatMap(page => page.users);

  return (
    <SearchResults
      search={search}
      isEmpty={users.length === 0}
      hasNextPage={hasNextPage}
      isFetchingNextPage={isFetchingNextPage}
      fetchNextPage={fetchNextPage}
    >
      {users.map(user => (
        <SearchUserItem key={user._id} user={user} />
      ))}
    </SearchResults>
  );
}
