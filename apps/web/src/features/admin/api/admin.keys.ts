export const adminKeys = {
  all: ['admin'] as const,
  users: () => [...adminKeys.all, 'users'] as const,
  userList: (search: string) => [...adminKeys.users(), search] as const,
  messages: () => [...adminKeys.all, 'messages'] as const,
  failedNotifications: () => [...adminKeys.all, 'failedNotifications'] as const,
  failedNotificationList: () =>
    [...adminKeys.failedNotifications(), 'list'] as const,
  failedNotificationCount: () =>
    [...adminKeys.failedNotifications(), 'count'] as const,
};
