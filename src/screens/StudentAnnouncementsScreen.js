import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { SIZES, FONTS } from '../constants/theme';
import ScreenHeader from '../components/ScreenHeader';
import { announcementsService } from '../services/api';

const StudentAnnouncementsScreen = () => {
  const { theme } = useTheme();
  const colors = theme.colors;

  const [loading, setLoading] = useState(true);
  const [announcementsList, setAnnouncementsList] = useState([]);

  const loadAnnouncements = async () => {
    try {
      const { data, error } = await announcementsService.getAll();
      if (error) {
        Alert.alert('Error', error.message || 'Failed to load announcements.');
      } else {
        setAnnouncementsList(data || []);
      }
    } catch (err) {
      console.error('Error fetching announcements:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnnouncements();
  }, []);

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.contentContainer,
          Platform.OS === 'web' && { height: 'calc(100vh - 64px)', flexGrow: 0, flexBasis: 'auto' },
        ]}
        showsVerticalScrollIndicator={true}
      >
        <ScreenHeader
          title="Announcements"
          subtitle="Stay updated with the latest notices and exam announcements from administration."
        />

        {announcementsList.map((ann) => (
          <View
            key={ann.id}
            style={[styles.annCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={styles.cardHeader}>
              <View style={[styles.iconWrapper, { backgroundColor: `${colors.primary}12` }]}>
                <Ionicons name="megaphone" size={20} color={colors.primary} />
              </View>
              <View style={styles.headerInfo}>
                <Text style={[styles.annTitle, { color: colors.text }]}>{ann.title}</Text>
                <Text style={[styles.annMeta, { color: colors.textSecondary }]}>
                  Posted by {ann.author} • {formatDate(ann.publishedAt)}
                </Text>
              </View>
            </View>

            <Text style={[styles.annMessage, { color: colors.textSecondary }]}>
              {ann.message}
            </Text>
          </View>
        ))}

        {announcementsList.length === 0 && (
          <View style={{ flex: 1, paddingVertical: 48, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="megaphone-outline" size={48} color={colors.textTertiary} style={{ marginBottom: 12 }} />
            <Text style={{ fontSize: SIZES.md, ...FONTS.medium, color: colors.textSecondary }}>No announcements posted yet</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: SIZES.padding,
    paddingBottom: 48,
    flexGrow: 1,
  },
  annCard: {
    borderWidth: 1,
    borderRadius: SIZES.radiusLg,
    padding: 20,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  iconWrapper: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerInfo: {
    flex: 1,
  },
  annTitle: {
    fontSize: SIZES.base,
    ...FONTS.bold,
  },
  annMeta: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
    marginTop: 2,
  },
  annMessage: {
    fontSize: SIZES.md,
    ...FONTS.medium,
    lineHeight: 20,
  },
});

export default StudentAnnouncementsScreen;
