import { baseApi } from '@/services/baseApi';
import type {
  ContentPageDto,
  ContentPageRevisionDto,
  SaveContentPageRequest,
} from '@cars/types';

export const contentApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getContentPages: builder.query<ContentPageDto[], void>({
      query: () => '/admin/content',
      providesTags: ['ContentPages'],
    }),
    getContentPage: builder.query<ContentPageDto, number>({
      query: (id) => `/admin/content/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'ContentPages', id }],
    }),
    getContentRevisions: builder.query<ContentPageRevisionDto[], number>({
      query: (id) => `/admin/content/${id}/revisions`,
      providesTags: (_r, _e, id) => [{ type: 'ContentRevisions', id }],
    }),
    saveContentPage: builder.mutation<ContentPageDto, SaveContentPageRequest>({
      query: (body) => ({ url: '/admin/content', method: 'PUT', body }),
      invalidatesTags: ['ContentPages'],
    }),
    publishContentPage: builder.mutation<ContentPageDto, number>({
      query: (id) => ({ url: `/admin/content/${id}/publish`, method: 'POST' }),
      invalidatesTags: ['ContentPages', 'ContentRevisions'],
    }),
    unpublishContentPage: builder.mutation<ContentPageDto, number>({
      query: (id) => ({ url: `/admin/content/${id}/unpublish`, method: 'POST' }),
      invalidatesTags: ['ContentPages', 'ContentRevisions'],
    }),
    restoreContentRevision: builder.mutation<ContentPageDto, { id: number; revisionId: number }>({
      query: ({ id, revisionId }) => ({
        url: `/admin/content/${id}/restore/${revisionId}`,
        method: 'POST',
      }),
      invalidatesTags: ['ContentPages', 'ContentRevisions'],
    }),
    ensureContentPage: builder.mutation<ContentPageDto, { pageId: string; locale: string }>({
      query: (body) => ({ url: '/admin/content/ensure', method: 'POST', body }),
      invalidatesTags: ['ContentPages'],
    }),
    ensureAllContentPages: builder.mutation<{ created: number }, void>({
      query: () => ({ url: '/admin/content/ensure-all', method: 'POST' }),
      invalidatesTags: ['ContentPages'],
    }),
    deleteContentPage: builder.mutation<void, number>({
      query: (id) => ({ url: `/admin/content/${id}`, method: 'DELETE' }),
      invalidatesTags: ['ContentPages', 'ContentRevisions'],
    }),
  }),
});

export const {
  useGetContentPagesQuery,
  useGetContentPageQuery,
  useGetContentRevisionsQuery,
  useSaveContentPageMutation,
  usePublishContentPageMutation,
  useUnpublishContentPageMutation,
  useRestoreContentRevisionMutation,
  useEnsureContentPageMutation,
  useEnsureAllContentPagesMutation,
  useDeleteContentPageMutation,
} = contentApi;
