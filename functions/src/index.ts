import * as admin from 'firebase-admin';

if (!admin.apps.length) {
  admin.initializeApp();
}

export { manageAdminRole } from './auth/adminRoles';
export { submitEnquiryApi, submitSellPropertyApi } from './enquiries/handlers';
export { getPrivateDocumentUrl } from './uploads/privateDocuments';
export { dynamicSitemap } from './seo/sitemap';
export { searchPropertiesApi } from './properties/search';
export { publishScheduledBlogs } from './blogs/scheduler';
