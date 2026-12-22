import {
  DEFAULT_USER_PREFERENCES,
  type privacySchema,
  type unlockedCardsSchema,
  type userPreferencesSchema,
  type userRoleSchema,
} from '@logpose/contracts/common/user.schemas';
import type { ObjectId, WithId } from 'mongodb';
import type * as z from 'zod/v4';

export type UserPreferences = z.infer<typeof userPreferencesSchema>;

export type UserRole = z.infer<typeof userRoleSchema>;

export type UserDocument = {
  _id: ObjectId;
  username: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  displayName?: string;
  bio?: string;
  phoneNumber?: string;
  avatar: string;
  coverImage?: string;
  address?: string;
  role: UserRole;
  verified: boolean;
  isActive: boolean;
  experience: number;
  lastWatchedEpisode: number;
  unlockedCards: z.infer<typeof unlockedCardsSchema>;
  privacy: z.infer<typeof privacySchema>;
  /** Opcional en Mongo: los usuarios creados antes de settings no lo tienen. */
  preferences?: UserPreferences;
  /** Solo los invitados: cuándo borra el worker la cuenta. */
  guestExpiresAt?: Date;
  followers: ObjectId[];
  following: ObjectId[];
  createdAt?: Date;
  updatedAt?: Date;
};

/**
 * Rellena las preferencias que falten con los valores por defecto, grupo a grupo.
 * Sin esto, un usuario antiguo (sin `preferences` en Mongo) rompería
 * `sessionUserSchema` al serializar.
 */
export function withPreferenceDefaults(
  preferences: Partial<UserPreferences> | undefined,
): UserPreferences {
  return {
    notifications: {
      ...DEFAULT_USER_PREFERENCES.notifications,
      ...preferences?.notifications,
    },
    timeline: {
      ...DEFAULT_USER_PREFERENCES.timeline,
      ...preferences?.timeline,
    },
    accessibility: {
      ...DEFAULT_USER_PREFERENCES.accessibility,
      ...preferences?.accessibility,
    },
    serie: {
      ...DEFAULT_USER_PREFERENCES.serie,
      ...preferences?.serie,
    },
  };
}

function fullName(
  doc: Pick<
    UserDocument,
    'firstName' | 'lastName' | 'displayName' | 'username'
  >,
) {
  if (doc.firstName && doc.lastName) {
    return `${doc.firstName} ${doc.lastName}`;
  }

  return doc.displayName || doc.username;
}

export function serializeUserProfile(user: WithId<UserDocument>) {
  return {
    _id: user._id.toString(),
    username: user.username,
    firstName: user.firstName,
    lastName: user.lastName,
    displayName: user.displayName,
    bio: user.bio,
    avatar: user.avatar,
    coverImage: user.coverImage,
    role: user.role,
    verified: user.verified,
    isActive: user.isActive,
    experience: user.experience,
    lastWatchedEpisode: user.lastWatchedEpisode,
    unlockedCards: user.unlockedCards,
    privacy: user.privacy,
    createdAt: user.createdAt?.toISOString(),
    updatedAt: user.updatedAt?.toISOString(),
    fullName: fullName(user),
  };
}

export function serializeSessionUser(user: WithId<UserDocument>) {
  return {
    ...serializeUserProfile(user),
    email: user.email,
    phoneNumber: user.phoneNumber,
    address: user.address,
    following: user.following.map(String),
    preferences: withPreferenceDefaults(user.preferences),
    guestExpiresAt: user.guestExpiresAt?.toISOString(),
  };
}

export function serializeUserSummary(user: WithId<UserDocument>) {
  return {
    _id: user._id.toString(),
    username: user.username,
    firstName: user.firstName,
    lastName: user.lastName,
    avatar: user.avatar,
    displayName: user.displayName,
    verified: user.verified,
    bio: user.bio,
    role: user.role,
    isActive: user.isActive,
  };
}

export function serializeUserListEntry(
  user: WithId<UserDocument>,
  warningsCount: number,
) {
  return {
    ...serializeUserSummary(user),
    email: user.email,
    createdAt: user.createdAt?.toISOString(),
    warningsCount,
  };
}

export function serializeUserRankingEntry(user: WithId<UserDocument>) {
  return {
    _id: user._id.toString(),
    username: user.username,
    firstName: user.firstName,
    lastName: user.lastName,
    avatar: user.avatar,
    displayName: user.displayName,
    verified: user.verified,
    experience: user.experience,
  };
}

export function serializeAuthorEmbed(author: WithId<UserDocument>) {
  return {
    _id: author._id.toString(),
    username: author.username,
    firstName: author.firstName,
    lastName: author.lastName,
    avatar: author.avatar,
    displayName: author.displayName,
    verified: author.verified,
    isActive: author.isActive,
  };
}
