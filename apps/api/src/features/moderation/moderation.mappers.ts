import type { ObjectId, WithId } from 'mongodb';

export type WarningDocument = {
  _id: ObjectId;
  userId: ObjectId;
  reason: string;
  /** Copia del post en el momento de avisar. */
  post?: { _id: ObjectId; text: string };
  createdAt: Date;
  retired?: { reason: string; at: Date };
};

export type NoticeBody =
  | { kind: 'warning'; reason: string; postText?: string; activeCount: number }
  | { kind: 'warning_retired'; reason: string; warningReason: string }
  | { kind: 'reactivated'; activeCount: number };

export type NewAccountNotice = NoticeBody & {
  userId: ObjectId;
  createdAt: Date;
};

export type AccountNoticeDocument = NewAccountNotice & {
  _id: ObjectId;
  /** Cuándo pulsó «Entendido»; sin él, aún no la ha visto. */
  seenAt?: Date;
};

export function serializeWarning(warning: WithId<WarningDocument>) {
  return {
    _id: warning._id.toString(),
    reason: warning.reason,
    post: warning.post
      ? { _id: warning.post._id.toString(), text: warning.post.text }
      : null,
    createdAt: warning.createdAt.toISOString(),
    retired: warning.retired
      ? { reason: warning.retired.reason, at: warning.retired.at.toISOString() }
      : null,
  };
}

export function serializeAccountNotice({
  _id,
  userId: _userId,
  seenAt: _seenAt,
  createdAt,
  ...notice
}: WithId<AccountNoticeDocument>) {
  const fields = { _id: _id.toString(), createdAt: createdAt.toISOString() };

  return notice.kind === 'warning'
    ? { ...fields, ...notice, postText: notice.postText ?? null }
    : { ...fields, ...notice };
}
