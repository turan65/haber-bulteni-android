import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator, FlatList, Image, Linking, Pressable, RefreshControl,
  SafeAreaView, StatusBar, StyleSheet, Text, TextInput, View
} from "react-native";
import { XMLParser } from "fast-xml-parser";

const CATEGORIES = [
  { id: "Tümü", query: "Türkiye" },
  { id: "Gündem", query: "Türkiye gündem" },
  { id: "Dünya", query: "dünya haberleri" },
  { id: "Ekonomi", query: "Türkiye ekonomi" },
  { id: "Spor", query: "Türkiye spor" },
  { id: "Teknoloji", query: "teknoloji" },
  { id: "Sağlık", query: "sağlık" }
];

const C = {
  navy: "#102746", navy2: "#17395F", blue: "#2864C8",
  red: "#F0444F", bg: "#F4F6FA", white: "#FFFFFF",
  ink: "#17243A", muted: "#78869A", line: "#E8EDF3",
  pale: "#EAF1FC", green: "#20A477", gold: "#D99A27"
};

const googleNewsUrl = q =>
  `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=tr&gl=TR&ceid=TR:tr`;

const toArray = v => !v ? [] : Array.isArray(v) ? v : [v];

function clean(v) {
  if (typeof v !== "string") return "";
  return v.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim();
}

function imageFromItem(item) {
  const candidates = [
    item?.["media:content"]?.["@_url"],
    item?.["media:thumbnail"]?.["@_url"],
    item?.enclosure?.["@_url"],
    item?.enclosure?.url
  ].filter(Boolean);
  if (candidates.length) return candidates[0];
  const html = typeof item?.description === "string" ? item.description : "";
  const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  return match?.[1] || "";
}

function parseFeed(xml, category) {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
    htmlEntities: true
  });
  const parsed = parser.parse(xml);
  return toArray(parsed?.rss?.channel?.item).map((it, i) => {
    const src = it.source;
    return {
      id: `${category}-${it.guid?.["#text"] || it.guid || it.link || i}`,
      title: clean(it.title) || "Başlıksız haber",
      link: it.link || "",
      published: it.pubDate || "",
      description: clean(it.description || ""),
      imageUrl: imageFromItem(it),
      source: clean(typeof src === "object" ? src["#text"] : src || "Google Haberler"),
      category
    };
  }).filter(x => x.link && x.title);
}

function dateText(s) {
  if (!s) return "Güncel";
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? "Güncel" :
    d.toLocaleString("tr-TR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

function AdSlot({ compact = false }) {
  return (
    <View style={[styles.adSlot, compact && styles.adCompact]}>
      <View style={styles.adTop}>
        <Text style={styles.adEyebrow}>SPONSORLU ALAN</Text>
        <View style={styles.adPill}><Text style={styles.adPillText}>REKLAM</Text></View>
      </View>
      <Text style={styles.adTitle}>Markanız burada yer alabilir</Text>
      <Text style={styles.adCaption}>Bu alan, yayın öncesinde gerçek reklam ağıyla bağlanacaktır.</Text>
    </View>
  );
}

function SectionHeading({ title, action }) {
  return (
    <View style={styles.sectionHeading}>
      <View style={styles.sectionAccent} />
      <Text style={styles.sectionTitle}>{title}</Text>
      {!!action && <Text style={styles.sectionAction}>{action}</Text>}
    </View>
  );
}

function FeaturedCard({ item, onOpen }) {
  return (
    <Pressable onPress={() => onOpen(item)} style={styles.featuredCard}>
      <View style={styles.featuredImage}>
        {item.imageUrl ? (
          <Image source={{ uri: item.imageUrl }} style={styles.featuredPhoto} resizeMode="cover"
            onError={() => {}} />
        ) : (
          <>
            <View style={styles.featuredImageGlow} />
            <View style={styles.featuredIconCircle}><Text style={styles.featuredIcon}>📰</Text></View>
          </>
        )}
        <View style={styles.featuredImageShade} />
        <View style={styles.featuredImageLabel}><Text style={styles.featuredImageLabelText}>GÜNÜN ÖNE ÇIKANI</Text></View>
      </View>
      <View style={styles.featuredContent}>
        <View style={styles.metaLine}>
          <Text style={styles.categoryLabel}>{item.category.toLocaleUpperCase("tr-TR")}</Text>
          <Text style={styles.metaDot}>•</Text>
          <Text style={styles.metaText}>{dateText(item.published)}</Text>
        </View>
        <Text style={styles.featuredTitle} numberOfLines={3}>{item.title}</Text>
        {!!item.description && <Text style={styles.featuredDesc} numberOfLines={2}>{item.description}</Text>}
        <View style={styles.featuredFooter}>
          <Text style={styles.sourceLabel}>{item.source}</Text>
          <Text style={styles.readMore}>Haberi oku ↗</Text>
        </View>
      </View>
    </Pressable>
  );
}

function NewsCard({ item, saved, onSave, onOpen, compact = false }) {
  return (
    <View style={[styles.newsCard, compact && styles.compactCard]}>
      <Pressable onPress={() => onOpen(item)} style={styles.newsMain}>
        <View style={styles.newsContentRow}>
          <View style={styles.newsTextColumn}>
            <View style={styles.newsMeta}>
              <Text style={styles.categoryLabel}>{item.category.toLocaleUpperCase("tr-TR")}</Text>
              <Text style={styles.metaDot}>•</Text>
              <Text style={styles.metaText}>{dateText(item.published)}</Text>
            </View>
            <Text style={styles.newsTitle} numberOfLines={3}>{item.title}</Text>
            {!!item.description && <Text style={styles.newsDesc} numberOfLines={2}>{item.description}</Text>}
          </View>
          {item.imageUrl ? (
            <Image source={{ uri: item.imageUrl }} style={styles.newsThumb} resizeMode="cover" />
          ) : (
            <View style={styles.newsThumbFallback}><Text style={styles.newsThumbGlyph}>H</Text></View>
          )}
        </View>
      </Pressable>
      <View style={styles.newsFooter}>
        <Text style={styles.sourceLabel} numberOfLines={1}>{item.source}</Text>
        <Pressable onPress={() => onSave(item)} hitSlop={10} style={styles.saveButton}>
          <Text style={[styles.saveIcon, saved && styles.saveIconActive]}>{saved ? "★" : "☆"}</Text>
          <Text style={[styles.saveLabel, saved && styles.saveLabelActive]}>{saved ? "Kaydedildi" : "Kaydet"}</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function App() {
  const [category, setCategory] = useState("Tümü");
  const [tab, setTab] = useState("Haberler");
  const [articles, setArticles] = useState([]);
  const [saved, setSaved] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadNews = useCallback(async (selected = category, refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setError("");
    try {
      const c = CATEGORIES.find(x => x.id === selected) || CATEGORIES[0];
      const response = await fetch(googleNewsUrl(c.query));
      if (!response.ok) throw new Error("Feed request failed");
      const parsed = parseFeed(await response.text(), selected);
      if (!parsed.length) throw new Error("No articles");
      setArticles(parsed);
    } catch (_) {
      setError("Haber akışı şu anda alınamadı. Bağlantınızı kontrol edip yeniden deneyin.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [category]);

  useEffect(() => { loadNews(category); }, [category]);

  const visible = useMemo(() => {
    const source = tab === "Kaydedilenler" ? saved : articles;
    const q = query.trim().toLocaleLowerCase("tr-TR");
    return q ? source.filter(a => `${a.title} ${a.description} ${a.source}`.toLocaleLowerCase("tr-TR").includes(q)) : source;
  }, [articles, saved, query, tab]);

  const toggleSave = item => setSaved(old =>
    old.some(x => x.id === item.id) ? old.filter(x => x.id !== item.id) : [item, ...old]
  );
  const openArticle = async item => {
    if (item.link) { try { await Linking.openURL(item.link); } catch (_) {} }
  };

  const featured = tab === "Haberler" && !query && visible.length ? visible[0] : null;
  const rest = featured ? visible.slice(1) : visible;

  const renderNews = ({ item }) => (
    <NewsCard item={item} saved={saved.some(x => x.id === item.id)}
      onSave={toggleSave} onOpen={openArticle} />
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={C.navy} />
      <View style={styles.topHeader}>
        <View style={styles.topLine}>
          <View style={styles.brandGroup}>
            <View style={styles.brandMark}><Text style={styles.brandMarkText}>H</Text></View>
            <View>
              <Text style={styles.brandName}>HABER BÜLTENİ</Text>
              <Text style={styles.brandSub}>GÜNDEMİN NABZI</Text>
            </View>
          </View>
          <Pressable style={styles.bellButton} onPress={() => {}}>
            <Text style={styles.bellGlyph}>♧</Text>
            <View style={styles.bellDot} />
          </Pressable>
        </View>
        <View style={styles.heroRow}>
          <View style={styles.heroCopy}>
            <Text style={styles.heroKicker}>HER AN, HER YERDE</Text>
            <Text style={styles.heroTitle}>Gündemden{'\n'}geri kalma.</Text>
            <Text style={styles.heroSubtitle}>Türkiye'nin gündemi, tek bir yerde.</Text>
          </View>
          <View style={styles.heroOrb}>
            <Text style={styles.heroOrbIcon}>✦</Text>
            <View style={styles.heroOrbSmall} />
          </View>
        </View>
        <View style={styles.liveStrip}>
          <View style={styles.liveIndicator} />
          <Text style={styles.liveText}>GÜNCEL HABER AKIŞI</Text>
          <Text style={styles.liveDivider}>|</Text>
          <Text style={styles.liveSub}>Kaynaklardan derlenir</Text>
        </View>
      </View>

      <View style={styles.searchWrap}>
        <Text style={styles.searchGlyph}>⌕</Text>
        <TextInput value={query} onChangeText={setQuery}
          placeholder="Haber, konu veya kaynak ara" placeholderTextColor="#98A4B5"
          style={styles.searchInput} returnKeyType="search" />
        {!!query && <Pressable onPress={() => setQuery("")}><Text style={styles.clearText}>Sil</Text></Pressable>}
      </View>

      <View style={styles.tabsRow}>
        <Pressable onPress={() => { setTab("Haberler"); setQuery(""); }}
          style={[styles.tabButton, tab === "Haberler" && styles.tabButtonActive]}>
          <Text style={[styles.tabText, tab === "Haberler" && styles.tabTextActive]}>Haber akışı</Text>
        </Pressable>
        <Pressable onPress={() => { setTab("Kaydedilenler"); setQuery(""); }}
          style={[styles.tabButton, tab === "Kaydedilenler" && styles.tabButtonActive]}>
          <Text style={[styles.tabText, tab === "Kaydedilenler" && styles.tabTextActive]}>Kaydedilenler</Text>
          <View style={styles.savedCount}><Text style={styles.savedCountText}>{saved.length}</Text></View>
        </Pressable>
        <Pressable style={styles.refreshButton} onPress={() => loadNews(category, true)}>
          <Text style={styles.refreshGlyph}>↻</Text>
        </Pressable>
      </View>

      {tab === "Haberler" && (
        <FlatList horizontal showsHorizontalScrollIndicator={false} data={CATEGORIES}
          keyExtractor={x => x.id} contentContainerStyle={styles.categoryRail}
          renderItem={({ item }) => (
            <Pressable onPress={() => setCategory(item.id)}
              style={[styles.categoryChip, category === item.id && styles.categoryChipSelected]}>
              <Text style={[styles.categoryText, category === item.id && styles.categoryTextSelected]}>{item.id}</Text>
            </Pressable>
          )} />
      )}

      {tab === "Haberler" && !loading && articles.length > 0 && (
        <Pressable style={styles.breakingStrip} onPress={() => openArticle(articles[0])}>
          <View style={styles.breakingBadge}><Text style={styles.breakingBadgeText}>SON DAKİKA</Text></View>
          <Text style={styles.breakingHeadline} numberOfLines={1}>{articles[0].title}</Text>
          <Text style={styles.breakingArrow}>›</Text>
        </Pressable>
      )}

      {loading && !refreshing ? (
        <View style={styles.center}><ActivityIndicator size="large" color={C.blue}/><Text style={styles.loadingText}>En güncel haberler yükleniyor...</Text></View>
      ) : error && tab === "Haberler" && articles.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyIcon}>⌁</Text>
          <Text style={styles.emptyTitle}>Şu an bağlantı kuramadık</Text>
          <Text style={styles.emptyText}>{error}</Text>
          <Pressable style={styles.retryButton} onPress={() => loadNews(category)}><Text style={styles.retryText}>Yeniden dene</Text></Pressable>
        </View>
      ) : (
        <FlatList
          data={rest}
          keyExtractor={x => x.id}
          renderItem={renderNews}
          contentContainerStyle={styles.feed}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadNews(category, true)} tintColor={C.blue}/>}
          ListHeaderComponent={
            <View>
              {tab === "Haberler" ? (
                <>
                  <SectionHeading title={query ? "Arama sonuçları" : "Öne çıkan haber"} action={visible.length ? `${visible.length} haber` : ""}/>
                  {featured && <FeaturedCard item={featured} onOpen={openArticle}/>}
                  <View style={styles.listHeading}>
                    <SectionHeading title={query ? "Sonuçlar" : "Son gelişmeler"} />
                    <Text style={styles.sortLabel}>EN YENİ</Text>
                  </View>
                </>
              ) : <SectionHeading title="Kaydettiğin haberler" action={`${visible.length} haber`} />}
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>{tab === "Kaydedilenler" ? "☆" : "⌕"}</Text>
              <Text style={styles.emptyTitle}>{tab === "Kaydedilenler" ? "Henüz haber kaydetmedin" : "Sonuç bulunamadı"}</Text>
              <Text style={styles.emptyText}>{tab === "Kaydedilenler" ? "Daha sonra okumak istediğin haberleri yıldızla." : "Başka bir kelime veya kategori deneyebilirsin."}</Text>
            </View>
          }
          ListFooterComponent={<View style={styles.footer}><AdSlot/><Text style={styles.disclaimer}>Haber başlıkları ve kısa özetler kaynaklardan derlenir. Ayrıntılar için orijinal yayını ziyaret edin.</Text></View>}
        />
      )}

      <View style={styles.bottomNav}>
        <Pressable onPress={() => { setTab("Haberler"); setQuery(""); }} style={styles.navItem}>
          <Text style={[styles.navIcon, tab === "Haberler" && styles.navIconActive]}>⌂</Text>
          <Text style={[styles.navLabel, tab === "Haberler" && styles.navLabelActive]}>Ana sayfa</Text>
        </Pressable>
        <Pressable onPress={() => { setTab("Haberler"); setQuery(""); }} style={styles.navItem}>
          <Text style={styles.navIcon}>⌕</Text><Text style={styles.navLabel}>Keşfet</Text>
        </Pressable>
        <Pressable onPress={() => { setTab("Kaydedilenler"); setQuery(""); }} style={styles.navItem}>
          <Text style={[styles.navIcon, tab === "Kaydedilenler" && styles.navIconActive]}>☆</Text>
          <Text style={[styles.navLabel, tab === "Kaydedilenler" && styles.navLabelActive]}>Kaydedilen</Text>
        </Pressable>
        <Pressable onPress={() => {}} style={styles.navItem}>
          <Text style={styles.navIcon}>☰</Text><Text style={styles.navLabel}>Menü</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  topHeader: { backgroundColor: C.navy, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 18, borderBottomLeftRadius: 25, borderBottomRightRadius: 25 },
  topLine: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brandGroup: { flexDirection: "row", alignItems: "center" },
  brandMark: { width: 40, height: 40, borderRadius: 13, backgroundColor: C.red, alignItems: "center", justifyContent: "center", marginRight: 10, shadowColor: C.red, shadowOpacity: .3, shadowRadius: 8, elevation: 3 },
  brandMarkText: { color: C.white, fontWeight: "900", fontSize: 24 },
  brandName: { color: C.white, fontSize: 14, fontWeight: "900", letterSpacing: 1.15 },
  brandSub: { color: "#AFC2D9", fontSize: 8, fontWeight: "800", letterSpacing: 1.8, marginTop: 3 },
  bellButton: { width: 38, height: 38, borderRadius: 13, backgroundColor: "#254362", alignItems: "center", justifyContent: "center" },
  bellGlyph: { color: C.white, fontSize: 21, transform: [{ rotate: "180deg" }] },
  bellDot: { position: "absolute", top: 8, right: 9, width: 6, height: 6, borderRadius: 3, backgroundColor: C.red },
  heroRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 22 },
  heroCopy: { flex: 1 },
  heroKicker: { color: "#FF9298", fontSize: 9, fontWeight: "900", letterSpacing: 2 },
  heroTitle: { color: C.white, fontSize: 29, lineHeight: 33, fontWeight: "900", marginTop: 7, letterSpacing: -.6 },
  heroSubtitle: { color: "#C8D6E7", fontSize: 11, marginTop: 8 },
  heroOrb: { width: 100, height: 100, borderRadius: 50, backgroundColor: "#1D426A", borderWidth: 1, borderColor: "#365B80", alignItems: "center", justifyContent: "center", marginRight: 5 },
  heroOrbIcon: { color: "#F7C86A", fontSize: 48, fontWeight: "300" },
  heroOrbSmall: { position: "absolute", width: 13, height: 13, borderRadius: 7, backgroundColor: C.red, top: 12, right: 12 },
  liveStrip: { flexDirection: "row", alignItems: "center", marginTop: 20, backgroundColor: "#1B3A5D", borderRadius: 9, paddingHorizontal: 11, paddingVertical: 9 },
  liveIndicator: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#4CD5A3", marginRight: 7 },
  liveText: { color: C.white, fontSize: 9, fontWeight: "900", letterSpacing: .7 },
  liveDivider: { color: "#7189A4", marginHorizontal: 8, fontSize: 10 },
  liveSub: { color: "#B7C8DB", fontSize: 9 },
  searchWrap: { height: 48, backgroundColor: C.white, borderRadius: 14, marginHorizontal: 17, marginTop: 13, marginBottom: 9, paddingHorizontal: 13, flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: C.line, shadowColor: "#152A45", shadowOpacity: .05, shadowRadius: 8, elevation: 1 },
  searchGlyph: { fontSize: 25, color: "#8090A5", marginRight: 8 },
  searchInput: { flex: 1, color: C.ink, fontSize: 13 },
  clearText: { color: C.blue, fontSize: 11, fontWeight: "800" },
  tabsRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 18, marginBottom: 5 },
  tabButton: { flexDirection: "row", alignItems: "center", paddingVertical: 8, paddingHorizontal: 12, borderRadius: 9, marginRight: 5 },
  tabButtonActive: { backgroundColor: C.pale },
  tabText: { color: C.muted, fontSize: 11, fontWeight: "800" },
  tabTextActive: { color: C.blue },
  savedCount: { backgroundColor: "#E9EDF3", borderRadius: 8, paddingHorizontal: 5, paddingVertical: 2, marginLeft: 5 },
  savedCountText: { color: C.muted, fontSize: 9, fontWeight: "800" },
  refreshButton: { marginLeft: "auto", width: 34, height: 32, alignItems: "center", justifyContent: "center" },
  refreshGlyph: { color: C.blue, fontSize: 22 },
  categoryRail: { paddingHorizontal: 17, paddingTop: 4, paddingBottom: 8 },
  breakingStrip: { flexDirection: "row", alignItems: "center", backgroundColor: "#FFF1F1", marginHorizontal: 16, marginTop: 3, marginBottom: 7, borderRadius: 10, paddingVertical: 9, paddingHorizontal: 9, borderWidth: 1, borderColor: "#FFDADB" },
  breakingBadge: { backgroundColor: C.red, borderRadius: 5, paddingHorizontal: 7, paddingVertical: 5, marginRight: 8 },
  breakingBadgeText: { color: C.white, fontSize: 8, fontWeight: "900", letterSpacing: .5 },
  breakingHeadline: { color: "#8F3038", fontSize: 10, fontWeight: "800", flex: 1 },
  breakingArrow: { color: C.red, fontSize: 22, marginLeft: 5, lineHeight: 22 },
  categoryChip: { backgroundColor: C.white, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, marginRight: 7, borderWidth: 1, borderColor: C.line },
  categoryChipSelected: { backgroundColor: C.blue, borderColor: C.blue },
  categoryText: { color: "#69788D", fontSize: 11, fontWeight: "800" },
  categoryTextSelected: { color: C.white },
  feed: { paddingHorizontal: 16, paddingBottom: 14 },
  sectionHeading: { flexDirection: "row", alignItems: "center", marginTop: 8, marginBottom: 11 },
  sectionAccent: { width: 4, height: 18, borderRadius: 3, backgroundColor: C.red, marginRight: 8 },
  sectionTitle: { color: C.ink, fontSize: 16, fontWeight: "900", letterSpacing: -.2 },
  sectionAction: { marginLeft: "auto", color: C.muted, fontSize: 10, fontWeight: "700" },
  featuredCard: { backgroundColor: C.white, borderRadius: 17, overflow: "hidden", borderWidth: 1, borderColor: C.line, marginBottom: 17, shadowColor: "#152A45", shadowOpacity: .06, shadowRadius: 10, elevation: 2 },
  featuredImage: { height: 154, backgroundColor: C.navy2, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  featuredPhoto: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  featuredImageShade: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(8, 24, 43, 0.16)" },
  featuredImageGlow: { position: "absolute", width: 220, height: 220, borderRadius: 110, borderWidth: 1, borderColor: "#42648A", top: -105, right: -20 },
  featuredIconCircle: { width: 66, height: 66, borderRadius: 33, backgroundColor: "#254B75", borderWidth: 1, borderColor: "#52759A", alignItems: "center", justifyContent: "center" },
  featuredIcon: { fontSize: 31 },
  featuredImageLabel: { position: "absolute", left: 13, bottom: 12, backgroundColor: C.red, borderRadius: 5, paddingHorizontal: 8, paddingVertical: 5 },
  featuredImageLabelText: { color: C.white, fontSize: 8, fontWeight: "900", letterSpacing: .8 },
  featuredContent: { padding: 14 },
  metaLine: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  categoryLabel: { color: C.red, fontSize: 8, fontWeight: "900", letterSpacing: .8 },
  metaDot: { color: "#A4AFBD", marginHorizontal: 6, fontSize: 10 },
  metaText: { color: C.muted, fontSize: 9 },
  featuredTitle: { color: C.ink, fontSize: 17, lineHeight: 23, fontWeight: "900" },
  featuredDesc: { color: "#6D7B8F", fontSize: 11, lineHeight: 17, marginTop: 7 },
  featuredFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderTopWidth: 1, borderTopColor: "#F0F2F6", marginTop: 12, paddingTop: 10 },
  sourceLabel: { color: C.muted, fontSize: 9, flex: 1, marginRight: 8 },
  readMore: { color: C.blue, fontSize: 10, fontWeight: "900" },
  listHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sortLabel: { color: C.green, fontSize: 8, fontWeight: "900", letterSpacing: .8, marginTop: 7 },
  newsCard: { backgroundColor: C.white, borderRadius: 15, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: C.line },
  compactCard: { marginBottom: 8 },
  newsMain: {},
  newsContentRow: { flexDirection: "row", alignItems: "flex-start" },
  newsTextColumn: { flex: 1, paddingRight: 10 },
  newsThumb: { width: 92, height: 86, borderRadius: 10, backgroundColor: "#E4EAF2" },
  newsThumbFallback: { width: 92, height: 86, borderRadius: 10, backgroundColor: C.pale, alignItems: "center", justifyContent: "center" },
  newsThumbGlyph: { color: C.blue, fontSize: 27, fontWeight: "900" },
  newsMeta: { flexDirection: "row", alignItems: "center", marginBottom: 7 },
  newsTitle: { color: C.ink, fontSize: 14, lineHeight: 20, fontWeight: "800" },
  newsDesc: { color: "#738196", fontSize: 10, lineHeight: 15, marginTop: 6 },
  newsFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: "#F0F2F6", marginTop: 10, paddingTop: 8 },
  saveButton: { flexDirection: "row", alignItems: "center", paddingHorizontal: 5, paddingVertical: 2 },
  saveIcon: { color: C.blue, fontSize: 16, marginRight: 4 },
  saveIconActive: { color: C.gold },
  saveLabel: { color: C.blue, fontSize: 9, fontWeight: "800" },
  saveLabelActive: { color: C.gold },
  adSlot: { backgroundColor: "#EDF2F8", borderRadius: 13, borderWidth: 1, borderColor: "#DCE5F0", padding: 13, marginBottom: 12 },
  adCompact: { padding: 9 },
  adTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  adEyebrow: { color: "#8998AA", fontSize: 8, fontWeight: "900", letterSpacing: 1 },
  adPill: { backgroundColor: "#DDE6F1", borderRadius: 4, paddingHorizontal: 6, paddingVertical: 3 },
  adPillText: { color: "#667B95", fontSize: 7, fontWeight: "900" },
  adTitle: { color: "#52647A", fontSize: 12, fontWeight: "900", marginTop: 8 },
  adCaption: { color: "#8996A7", fontSize: 9, marginTop: 3 },
  footer: { paddingTop: 9 },
  disclaimer: { color: "#8A96A7", textAlign: "center", fontSize: 9, lineHeight: 14, marginHorizontal: 8, marginBottom: 8 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28 },
  loadingText: { color: C.muted, fontSize: 12, marginTop: 12 },
  retryButton: { backgroundColor: C.blue, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10, marginTop: 14 },
  retryText: { color: C.white, fontWeight: "900", fontSize: 11 },
  emptyState: { alignItems: "center", paddingHorizontal: 28, paddingVertical: 38 },
  emptyIcon: { color: "#AAB6C6", fontSize: 35, marginBottom: 8 },
  emptyTitle: { color: C.ink, fontWeight: "900", fontSize: 14 },
  emptyText: { color: C.muted, textAlign: "center", fontSize: 11, lineHeight: 17, marginTop: 6 },
  bottomNav: { flexDirection: "row", justifyContent: "space-around", alignItems: "center", backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 8, paddingBottom: 7 },
  navItem: { alignItems: "center", minWidth: 62 },
  navIcon: { color: "#94A0B0", fontSize: 20, lineHeight: 24 },
  navIconActive: { color: C.blue },
  navLabel: { color: "#94A0B0", fontSize: 8, fontWeight: "700", marginTop: 2 },
  navLabelActive: { color: C.blue }
});
