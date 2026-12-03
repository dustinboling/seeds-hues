/**
 * Browser-side wishlist calls: thin wrappers over the account callApi
 * (same-origin, no-store, problem+json reading). One function per run-1
 * seam plus the existing waitlist join the handoff reuses; every failure
 * surfaces as { status, code, message } for the caller's C-8/C-19 mapping.
 */
import { callApi, type ApiResult } from "../account/api";
import type { WaitlistJoinResult, WishlistDetail, WishlistList, WishlistMembership } from "./types";

export type { ApiResult };

export function fetchLists(): Promise<ApiResult<WishlistList[]>> {
  return callApi<WishlistList[]>("/api/v1/account/lists", undefined, "GET");
}

export function createList(name: string): Promise<ApiResult<WishlistList>> {
  return callApi<WishlistList>("/api/v1/account/lists", { name });
}

export function renameList(listId: number, name: string): Promise<ApiResult<WishlistList>> {
  return callApi<WishlistList>("/api/v1/account/lists/rename", { list_id: listId, name });
}

export function deleteList(listId: number): Promise<ApiResult<{ deleted: boolean; list_id: number }>> {
  return callApi<{ deleted: boolean; list_id: number }>("/api/v1/account/lists/delete", { list_id: listId });
}

export function fetchListDetail(listId: number): Promise<ApiResult<WishlistDetail>> {
  return callApi<WishlistDetail>(`/api/v1/account/lists/detail?list=${listId}`, undefined, "GET");
}

export function addToList(listId: number, variety: string | number): Promise<ApiResult<{ list_id: number; variety: string; added: boolean; on_list: true }>> {
  return callApi("/api/v1/account/lists/items/add", { list_id: listId, variety });
}

export function removeFromList(listId: number, variety: string | number): Promise<ApiResult<{ list_id: number; removed: boolean; on_list: false }>> {
  return callApi("/api/v1/account/lists/items/remove", { list_id: listId, variety });
}

export function fetchMembership(slug: string): Promise<ApiResult<WishlistMembership>> {
  return callApi<WishlistMembership>(`/api/v1/account/lists/membership?variety=${encodeURIComponent(slug)}`, undefined, "GET");
}

/** The EXISTING signed-in join seam, reused in place by the list-page handoff. */
export function joinWaitlist(slug: string): Promise<ApiResult<WaitlistJoinResult>> {
  return callApi<WaitlistJoinResult>("/api/v1/account/waitlist/join", { variety: slug });
}
