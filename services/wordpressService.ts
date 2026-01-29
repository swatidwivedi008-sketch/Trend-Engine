import { ContentDraft } from "../types";

// This is a simulation since we cannot authenticate with a real WP instance from this frontend-only environment without CORS/Auth proxy.
export const publishToWordPress = async (draft: ContentDraft, siteUrl: string): Promise<{ success: boolean; url?: string }> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        success: true,
        url: `${siteUrl}/blog/${draft.topic.toLowerCase().replace(/ /g, '-')}`
      });
    }, 1500);
  });
};