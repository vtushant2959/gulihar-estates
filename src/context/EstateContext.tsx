import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { SEED_SEO_CONFIGS, SEED_SITE_CONTENT } from '../data/seedContent';
import { SEED_CATEGORIES, SEED_LOCATIONS } from '../data/seedTaxonomy';
import { useAuth } from '../hooks/useAuth';
import {
  deleteBlogAdmin,
  fetchAllBlogsAdmin,
  fetchPublishedBlogs,
  saveBlogAdmin,
} from '../services/blogService';
import {
  fetchPublicSettings,
  fetchSiteContent,
  savePublicSettingsAdmin,
  saveSiteContentAdmin,
} from '../services/contentService';
import {
  initializeMarketingIntegrations,
  resolveEffectiveSiteSettings,
} from '../lib/analytics';
import {
  deleteLeadAdmin,
  fetchAllLeadsAdmin,
  subscribeAllLeadsAdmin,
  updateLeadAdmin,
} from '../services/crmService';
import { submitPublicEnquiry, type CreateEnquiryInput } from '../services/enquiryService';
import {
  deleteLocationAdmin,
  deletePropertyAdmin,
  fetchAllPropertiesAdmin,
  fetchCategories,
  fetchLocations,
  fetchPublishedLocationCounts,
  fetchPublishedProperties,
  saveCategoryAdmin,
  saveLocationAdmin,
  savePropertyAdmin,
  seedStructuralTaxonomyAdmin,
} from '../services/propertyService';
import {
  submitSellPropertyLead,
  type SubmitSellPropertyOptions,
} from '../services/sellPropertyService';
import { fetchSeoPages, saveSeoPageAdmin } from '../services/seoService';
import type {
  AdminUser,
  BlogArticle,
  CategoryConfig,
  Lead,
  LeadStatus,
  LocationConfig,
  Property,
  PropertyCategory,
  SeoPageConfig,
  SiteContent,
  SiteSettings,
  SubcategoryConfig,
} from '../types';
import {
  canManageContentAndSeo,
  canManageLeads,
  canManageProperties,
  canManageTaxonomy,
} from '../utils/rbac';

interface EstateContextValue {
  properties: Property[];
  propertiesLoading: boolean;
  propertiesError: string | null;
  locationCounts: Record<string, number>;
  locations: LocationConfig[];
  categories: CategoryConfig[];
  articles: BlogArticle[];
  articlesLoading: boolean;
  leads: Lead[];
  leadsLoading: boolean;
  leadsError: string | null;
  siteContent: SiteContent;
  siteSettings: SiteSettings;
  seoConfigs: SeoPageConfig[];
  adminUser: AdminUser | null;
  authReady: boolean;

  // Refresh helpers
  refreshPublicData: () => Promise<void>;
  refreshAdminData: () => Promise<void>;

  // Property mutations (Admin)
  addProperty: (property: Property) => Promise<{ ok: boolean; error?: string }>;
  updateProperty: (property: Property) => Promise<{ ok: boolean; error?: string }>;
  deleteProperty: (id: string) => Promise<{ ok: boolean; error?: string }>;

  // Taxonomy mutations (Admin)
  addLocation: (location: LocationConfig) => Promise<{ ok: boolean; error?: string }>;
  updateLocation: (location: LocationConfig) => Promise<{ ok: boolean; error?: string }>;
  deleteLocation: (id: string) => Promise<{ ok: boolean; error?: string }>;
  addSubcategory: (
    category: PropertyCategory,
    sub: SubcategoryConfig
  ) => Promise<{ ok: boolean; error?: string }>;
  deleteSubcategory: (
    category: PropertyCategory,
    subId: string
  ) => Promise<{ ok: boolean; error?: string }>;
  updateCategory: (cat: CategoryConfig) => Promise<{ ok: boolean; error?: string }>;
  initializeDefaultTaxonomy: () => Promise<{ ok: boolean; error?: string }>;

  // Article mutations (Admin)
  addArticle: (article: BlogArticle) => Promise<{ ok: boolean; error?: string }>;
  updateArticle: (article: BlogArticle) => Promise<{ ok: boolean; error?: string }>;
  deleteArticle: (id: string) => Promise<{ ok: boolean; error?: string }>;

  // Public Lead submissions
  submitLead: (
    input: CreateEnquiryInput
  ) => Promise<{ ok: boolean; lead?: Lead; referenceNumber?: string; emailStatus?: string; error?: string }>;
  submitSellLead: (
    options: SubmitSellPropertyOptions
  ) => Promise<{ ok: boolean; lead?: Lead; referenceNumber?: string; emailStatus?: string; error?: string }>;

  // Authenticated CRM mutations
  updateLead: (
    id: string,
    updates: Partial<Pick<Lead, 'status' | 'priority' | 'assignedTo' | 'followUpDate' | 'notes'>>
  ) => Promise<{ ok: boolean; error?: string }>;
  updateLeadStatus: (id: string, status: LeadStatus) => Promise<{ ok: boolean; error?: string }>;
  addLeadNote: (id: string, note: string) => Promise<{ ok: boolean; error?: string }>;
  deleteLead: (id: string) => Promise<{ ok: boolean; error?: string }>;

  // CMS & SEO mutations (Admin)
  updateSiteContent: (content: SiteContent) => Promise<{ ok: boolean; error?: string }>;
  updateSiteSettings: (settings: SiteSettings) => Promise<{ ok: boolean; error?: string }>;
  updateSeoConfig: (config: SeoPageConfig) => Promise<{ ok: boolean; error?: string }>;
}

const EstateContext = createContext<EstateContextValue | null>(null);

function extractErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error) {
    try {
      const parsed = JSON.parse(err.message) as { error?: string };
      if (parsed?.error) return parsed.error;
    } catch {
      return err.message || fallback;
    }
  }
  return fallback;
}

export function EstateProvider({ children }: { children: React.ReactNode }) {
  const { adminUser, authReady } = useAuth();

  // Live Firestore state (never pre-populated with fake inventory or fake leads)
  const [properties, setProperties] = useState<Property[]>([]);
  const [propertiesLoading, setPropertiesLoading] = useState(true);
  const [propertiesError, setPropertiesError] = useState<string | null>(null);
  const [locationCounts, setLocationCounts] = useState<Record<string, number>>({});

  // Structural NCR taxonomy & brand copy fallbacks until Firestore docs are populated by admin
  const [locations, setLocations] = useState<LocationConfig[]>(SEED_LOCATIONS);
  const [categories, setCategories] = useState<CategoryConfig[]>(SEED_CATEGORIES);
  const [articles, setArticles] = useState<BlogArticle[]>([]);
  const [articlesLoading, setArticlesLoading] = useState(true);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [leadsError, setLeadsError] = useState<string | null>(null);
  const [siteContent, setSiteContent] = useState<SiteContent>(SEED_SITE_CONTENT);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(() =>
    resolveEffectiveSiteSettings(null)
  );
  const [seoConfigs, setSeoConfigs] = useState<SeoPageConfig[]>(SEED_SEO_CONFIGS);

  const refreshPublicData = useCallback(async () => {
    setPropertiesLoading(true);
    setArticlesLoading(true);
    setPropertiesError(null);

    const [propsRes, locsRes, catsRes, blogsRes, contentRes, seoRes, settingsRes] =
      await Promise.allSettled([
        fetchPublishedProperties(48),
        fetchLocations(),
        fetchCategories(),
        fetchPublishedBlogs(40),
        fetchSiteContent(),
        fetchSeoPages(),
        fetchPublicSettings(),
      ]);

    if (propsRes.status === 'fulfilled') {
      setProperties(propsRes.value);
    } else {
      const reason = propsRes.reason;
      const code = (reason as { code?: string })?.code ?? '';
      const msg = reason instanceof Error ? reason.message.toLowerCase() : '';
      if (code === 'permission-denied' || msg.includes('missing or insufficient permissions')) {
        console.warn(
          'Firestore public read rules are not yet deployed on gulihar-estates; displaying empty published inventory.'
        );
        setProperties([]);
        setPropertiesError(null);
      } else {
        console.warn('Failed to fetch published properties:', reason);
        setPropertiesError('Unable to reach property inventory right now.');
      }
    }
    setPropertiesLoading(false);

    let resolvedLocations = SEED_LOCATIONS;
    if (locsRes.status === 'fulfilled' && locsRes.value.length > 0) {
      resolvedLocations = locsRes.value;
      setLocations(locsRes.value);
    }
    if (catsRes.status === 'fulfilled' && catsRes.value.length > 0) {
      setCategories(catsRes.value);
    }

    // Fetch exact server-side published counts per location only when inventory reaches the 48-listing showcase cap
    if (propsRes.status === 'fulfilled' && propsRes.value.length >= 48) {
      try {
        const slugs = resolvedLocations.map((l) => l.slug);
        const counts = await fetchPublishedLocationCounts(slugs);
        if (Object.keys(counts).length > 0) {
          setLocationCounts(counts);
        }
      } catch {
        // Fallback to counts derived from loaded properties if aggregation is not permitted yet
      }
    }
    if (blogsRes.status === 'fulfilled') {
      setArticles(blogsRes.value);
    }
    setArticlesLoading(false);

    if (contentRes.status === 'fulfilled' && contentRes.value) {
      setSiteContent((prev) => ({
        ...prev,
        ...contentRes.value,
        socialLinks: {
          ...prev.socialLinks,
          ...(contentRes.value?.socialLinks || {}),
        },
        navVisibility: {
          agriculturalLand: true,
          sellProperty: true,
          about: true,
          insights: true,
          contact: true,
          ...(prev.navVisibility || {}),
          ...(contentRes.value?.navVisibility || {}),
        },
      }));
    }

    if (seoRes.status === 'fulfilled' && seoRes.value.length > 0) {
      setSeoConfigs((prev) => {
        const merged = new Map(prev.map((cfg) => [cfg.path, cfg]));
        seoRes.value.forEach((cfg) => merged.set(cfg.path, cfg));
        return Array.from(merged.values());
      });
    }

    const remoteSettings = settingsRes.status === 'fulfilled' ? settingsRes.value : null;
    const mergedSettings = resolveEffectiveSiteSettings(remoteSettings);
    setSiteSettings(mergedSettings);
    initializeMarketingIntegrations(mergedSettings);
  }, []);

  const refreshAdminData = useCallback(async () => {
    if (!adminUser) {
      setLeads([]);
      return;
    }

    const tasks: Promise<void>[] = [];

    if (canManageProperties(adminUser.role)) {
      tasks.push(
        (async () => {
          setPropertiesLoading(true);
          try {
            const allProps = await fetchAllPropertiesAdmin();
            setProperties(allProps);
            setPropertiesError(null);
          } catch (err) {
            console.error('Admin properties load error:', err);
            setPropertiesError('Unable to load all admin properties.');
          } finally {
            setPropertiesLoading(false);
          }
        })()
      );
    }

    if (canManageContentAndSeo(adminUser.role)) {
      tasks.push(
        (async () => {
          setArticlesLoading(true);
          try {
            const allBlogs = await fetchAllBlogsAdmin();
            setArticles(allBlogs);
          } catch (err) {
            console.error('Admin blogs load error:', err);
          } finally {
            setArticlesLoading(false);
          }
        })()
      );
    }

    if (canManageLeads(adminUser.role)) {
      tasks.push(
        (async () => {
          setLeadsLoading(true);
          setLeadsError(null);
          try {
            const allLeads = await fetchAllLeadsAdmin();
            setLeads(allLeads);
          } catch (err) {
            console.error('Admin leads load error:', err);
            setLeadsError('Unable to load CRM leads. Verify your Firestore rules and role.');
          } finally {
            setLeadsLoading(false);
          }
        })()
      );
    }

    await Promise.all(tasks);
  }, [adminUser]);

  // Initial public data hydration
  useEffect(() => {
    void refreshPublicData();
  }, [refreshPublicData]);

  // Hydrate admin-scoped collections when an admin logs in; clear sensitive state on logout
  useEffect(() => {
    if (!authReady) return;
    if (!adminUser) {
      setLeads([]);
      setLeadsError(null);
      return;
    }

    void refreshAdminData();

    if (!canManageLeads(adminUser.role)) {
      return;
    }

    setLeadsLoading(true);
    const unsubscribe = subscribeAllLeadsAdmin(
      (liveLeads) => {
        setLeads(liveLeads);
        setLeadsError(null);
        setLeadsLoading(false);
      },
      (err) => {
        console.warn('Real-time CRM listener error:', err);
        setLeadsLoading(false);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [authReady, adminUser, refreshAdminData]);

  const addProperty = useCallback(
    async (property: Property) => {
      if (!adminUser || !canManageProperties(adminUser.role)) {
        return { ok: false, error: 'Insufficient permissions to add properties.' };
      }
      try {
        const saved = await savePropertyAdmin(property, true);
        setProperties((prev) => [saved, ...prev.filter((p) => p.id !== saved.id)]);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: extractErrorMessage(err, 'Unable to save property.') };
      }
    },
    [adminUser]
  );

  const updateProperty = useCallback(
    async (property: Property) => {
      if (!adminUser || !canManageProperties(adminUser.role)) {
        return { ok: false, error: 'Insufficient permissions to update properties.' };
      }
      try {
        const saved = await savePropertyAdmin(property, false);
        setProperties((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: extractErrorMessage(err, 'Unable to update property.') };
      }
    },
    [adminUser]
  );

  const deleteProperty = useCallback(
    async (id: string) => {
      if (!adminUser || !canManageProperties(adminUser.role)) {
        return { ok: false, error: 'Insufficient permissions to delete properties.' };
      }
      const target = properties.find((p) => p.id === id);
      if (!target) return { ok: false, error: 'Property not found.' };
      try {
        await deletePropertyAdmin(target);
        setProperties((prev) => prev.filter((p) => p.id !== id));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: extractErrorMessage(err, 'Unable to delete property.') };
      }
    },
    [adminUser, properties]
  );

  const addLocation = useCallback(
    async (location: LocationConfig) => {
      if (!adminUser || !canManageTaxonomy(adminUser.role)) {
        return { ok: false, error: 'Insufficient permissions to manage locations.' };
      }
      if (locations.some((l) => l.slug === location.slug)) {
        return { ok: false, error: 'A location with this slug already exists.' };
      }
      try {
        await saveLocationAdmin(location, true);
        setLocations((prev) => [...prev, location]);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: extractErrorMessage(err, 'Unable to create location.') };
      }
    },
    [adminUser, locations]
  );

  const updateLocation = useCallback(
    async (location: LocationConfig) => {
      if (!adminUser || !canManageTaxonomy(adminUser.role)) {
        return { ok: false, error: 'Insufficient permissions to update locations.' };
      }
      try {
        await saveLocationAdmin(location, false);
        setLocations((prev) => prev.map((l) => (l.id === location.id ? location : l)));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: extractErrorMessage(err, 'Unable to update location.') };
      }
    },
    [adminUser]
  );

  const deleteLocation = useCallback(
    async (id: string) => {
      if (!adminUser || !canManageTaxonomy(adminUser.role)) {
        return { ok: false, error: 'Insufficient permissions to delete locations.' };
      }
      try {
        await deleteLocationAdmin(id);
        setLocations((prev) => prev.filter((l) => l.id !== id));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: extractErrorMessage(err, 'Unable to delete location.') };
      }
    },
    [adminUser]
  );

  const updateCategory = useCallback(
    async (cat: CategoryConfig) => {
      if (!adminUser || !canManageTaxonomy(adminUser.role)) {
        return { ok: false, error: 'Insufficient permissions to manage categories.' };
      }
      try {
        await saveCategoryAdmin(cat);
        setCategories((prev) => prev.map((c) => (c.id === cat.id ? cat : c)));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: extractErrorMessage(err, 'Unable to save category.') };
      }
    },
    [adminUser]
  );

  const addSubcategory = useCallback(
    async (category: PropertyCategory, sub: SubcategoryConfig) => {
      const target = categories.find((c) => c.category === category);
      if (!target) return { ok: false, error: 'Category not found.' };
      if (target.subcategories.some((s) => s.slug === sub.slug)) {
        return { ok: false, error: 'Subcategory slug already exists.' };
      }
      const updated: CategoryConfig = {
        ...target,
        subcategories: [...target.subcategories, sub],
      };
      return updateCategory(updated);
    },
    [categories, updateCategory]
  );

  const deleteSubcategory = useCallback(
    async (category: PropertyCategory, subId: string) => {
      const target = categories.find((c) => c.category === category);
      if (!target) return { ok: false, error: 'Category not found.' };
      const updated: CategoryConfig = {
        ...target,
        subcategories: target.subcategories.filter((s) => s.id !== subId),
      };
      return updateCategory(updated);
    },
    [categories, updateCategory]
  );

  const initializeDefaultTaxonomy = useCallback(async () => {
    if (!adminUser || adminUser.role !== 'SUPER_ADMIN') {
      return { ok: false, error: 'Only Super Admin can initialize default taxonomy.' };
    }
    try {
      await seedStructuralTaxonomyAdmin(SEED_LOCATIONS, SEED_CATEGORIES);
      setLocations(SEED_LOCATIONS);
      setCategories(SEED_CATEGORIES);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: extractErrorMessage(err, 'Unable to seed taxonomy.') };
    }
  }, [adminUser]);

  const addArticle = useCallback(
    async (article: BlogArticle) => {
      if (!adminUser || !canManageContentAndSeo(adminUser.role)) {
        return { ok: false, error: 'Insufficient permissions to create articles.' };
      }
      try {
        const saved = await saveBlogAdmin(article, true);
        setArticles((prev) => [saved, ...prev.filter((a) => a.id !== saved.id)]);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: extractErrorMessage(err, 'Unable to publish article.') };
      }
    },
    [adminUser]
  );

  const updateArticle = useCallback(
    async (article: BlogArticle) => {
      if (!adminUser || !canManageContentAndSeo(adminUser.role)) {
        return { ok: false, error: 'Insufficient permissions to update articles.' };
      }
      try {
        const saved = await saveBlogAdmin(article, false);
        setArticles((prev) => prev.map((a) => (a.id === saved.id ? saved : a)));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: extractErrorMessage(err, 'Unable to update article.') };
      }
    },
    [adminUser]
  );

  const deleteArticle = useCallback(
    async (id: string) => {
      if (!adminUser || !canManageContentAndSeo(adminUser.role)) {
        return { ok: false, error: 'Insufficient permissions to delete articles.' };
      }
      const target = articles.find((a) => a.id === id);
      if (!target) return { ok: false, error: 'Article not found.' };
      try {
        await deleteBlogAdmin(target);
        setArticles((prev) => prev.filter((a) => a.id !== id));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: extractErrorMessage(err, 'Unable to delete article.') };
      }
    },
    [adminUser, articles]
  );

  const submitLead = useCallback(
    async (input: CreateEnquiryInput) => {
      const result = await submitPublicEnquiry(input);
      if (result.ok && result.lead && adminUser && canManageLeads(adminUser.role)) {
        setLeads((prev) => [result.lead!, ...prev]);
      }
      return result;
    },
    [adminUser]
  );

  const submitSellLead = useCallback(
    async (options: SubmitSellPropertyOptions) => {
      const result = await submitSellPropertyLead(options);
      if (result.ok && result.lead && adminUser && canManageLeads(adminUser.role)) {
        setLeads((prev) => [result.lead!, ...prev]);
      }
      return result;
    },
    [adminUser]
  );

  const updateLead = useCallback(
    async (
      id: string,
      updates: Partial<Pick<Lead, 'status' | 'priority' | 'assignedTo' | 'followUpDate' | 'notes'>>
    ) => {
      if (!adminUser || !canManageLeads(adminUser.role)) {
        return { ok: false, error: 'Insufficient permissions to update leads.' };
      }
      const target = leads.find((l) => l.id === id);
      if (!target) return { ok: false, error: 'Lead not found.' };
      try {
        await updateLeadAdmin(target, updates, adminUser);
        setLeads((prev) =>
          prev.map((l) =>
            l.id === id ? { ...l, ...updates, updatedAt: new Date().toISOString() } : l
          )
        );
        return { ok: true };
      } catch (err) {
        return { ok: false, error: extractErrorMessage(err, 'Unable to update lead.') };
      }
    },
    [adminUser, leads]
  );

  const updateLeadStatus = useCallback(
    (id: string, status: LeadStatus) => updateLead(id, { status }),
    [updateLead]
  );

  const addLeadNote = useCallback(
    async (id: string, note: string) => {
      const trimmed = note.trim();
      if (!trimmed) return { ok: false, error: 'Please enter a note.' };
      const target = leads.find((l) => l.id === id);
      if (!target) return { ok: false, error: 'Lead not found.' };
      return updateLead(id, { notes: [...target.notes, trimmed] });
    },
    [leads, updateLead]
  );

  const deleteLead = useCallback(
    async (id: string) => {
      if (!adminUser || !canManageLeads(adminUser.role)) {
        return { ok: false, error: 'Insufficient permissions to delete leads.' };
      }
      const target = leads.find((l) => l.id === id);
      if (!target) return { ok: false, error: 'Lead not found.' };
      try {
        await deleteLeadAdmin(target);
        setLeads((prev) => prev.filter((l) => l.id !== id));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: extractErrorMessage(err, 'Unable to delete lead.') };
      }
    },
    [adminUser, leads]
  );

  const updateSiteContent = useCallback(
    async (content: SiteContent) => {
      if (!adminUser || !canManageContentAndSeo(adminUser.role)) {
        return { ok: false, error: 'Insufficient permissions to update website content.' };
      }
      try {
        await saveSiteContentAdmin(content);
        setSiteContent(content);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: extractErrorMessage(err, 'Unable to save website content.') };
      }
    },
    [adminUser]
  );

  const updateSiteSettings = useCallback(
    async (settings: SiteSettings) => {
      if (!adminUser || (adminUser.role !== 'SUPER_ADMIN' && adminUser.role !== 'ADMIN')) {
        return { ok: false, error: 'Insufficient permissions to update marketing & site settings.' };
      }
      try {
        await savePublicSettingsAdmin(settings);
        setSiteSettings(settings);
        initializeMarketingIntegrations(settings);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: extractErrorMessage(err, 'Unable to save marketing settings.') };
      }
    },
    [adminUser]
  );

  const updateSeoConfig = useCallback(
    async (config: SeoPageConfig) => {
      if (!adminUser || !canManageContentAndSeo(adminUser.role)) {
        return { ok: false, error: 'Insufficient permissions to update SEO settings.' };
      }
      try {
        const saved = await saveSeoPageAdmin(config);
        setSeoConfigs((prev) => {
          const exists = prev.some((c) => c.path === saved.path);
          return exists ? prev.map((c) => (c.path === saved.path ? saved : c)) : [...prev, saved];
        });
        return { ok: true };
      } catch (err) {
        return { ok: false, error: extractErrorMessage(err, 'Unable to save SEO metadata.') };
      }
    },
    [adminUser]
  );

  const value = useMemo<EstateContextValue>(
    () => ({
      properties,
      propertiesLoading,
      propertiesError,
      locationCounts,
      locations,
      categories,
      articles,
      articlesLoading,
      leads,
      leadsLoading,
      leadsError,
      siteContent,
      siteSettings,
      seoConfigs,
      adminUser,
      authReady,
      refreshPublicData,
      refreshAdminData,
      addProperty,
      updateProperty,
      deleteProperty,
      addLocation,
      updateLocation,
      deleteLocation,
      addSubcategory,
      deleteSubcategory,
      updateCategory,
      initializeDefaultTaxonomy,
      addArticle,
      updateArticle,
      deleteArticle,
      submitLead,
      submitSellLead,
      updateLead,
      updateLeadStatus,
      addLeadNote,
      deleteLead,
      updateSiteContent,
      updateSiteSettings,
      updateSeoConfig,
    }),
    [
      properties,
      propertiesLoading,
      propertiesError,
      locationCounts,
      locations,
      categories,
      articles,
      articlesLoading,
      leads,
      leadsLoading,
      leadsError,
      siteContent,
      siteSettings,
      seoConfigs,
      adminUser,
      authReady,
      refreshPublicData,
      refreshAdminData,
      addProperty,
      updateProperty,
      deleteProperty,
      addLocation,
      updateLocation,
      deleteLocation,
      addSubcategory,
      deleteSubcategory,
      updateCategory,
      initializeDefaultTaxonomy,
      addArticle,
      updateArticle,
      deleteArticle,
      submitLead,
      submitSellLead,
      updateLead,
      updateLeadStatus,
      addLeadNote,
      deleteLead,
      updateSiteContent,
      updateSiteSettings,
      updateSeoConfig,
    ]
  );

  return <EstateContext.Provider value={value}>{children}</EstateContext.Provider>;
}

export function useEstate() {
  const ctx = useContext(EstateContext);
  if (!ctx) {
    throw new Error('useEstate must be used inside EstateProvider');
  }
  return ctx;
}
