import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { SIZES, FONTS } from '../constants/theme';
import ScreenHeader from '../components/ScreenHeader';
import Button from '../components/Button';
import { announcementsService } from '../services/api';

const AnnouncementsScreen = () => {
  const { theme } = useTheme();
  const colors = theme.colors;
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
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

  const handlePublish = async () => {
    if (!title.trim() || !message.trim()) {
      Alert.alert('Validation Error', 'Both title and message are required.');
      return;
    }

    setLoading(true);
    const { data, error } = await announcementsService.create({
      title: title.trim(),
      message: message.trim(),
    });

    if (error) {
      Alert.alert('Error', error.message || 'Failed to publish announcement.');
      setLoading(false);
    } else {
      setTitle('');
      setMessage('');
      Alert.alert('Success', 'Announcement published successfully!');
      loadAnnouncements();
    }
  };

  const handleDelete = (id) => {
    Alert.alert(
      'Delete Announcement',
      'Are you sure you want to delete this announcement?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            const { error } = await announcementsService.delete(id);
            if (error) {
              Alert.alert('Error', error.message || 'Failed to delete announcement.');
              setLoading(false);
            } else {
              loadAnnouncements();
            }
          },
        },
      ],
    );
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading && announcementsList.length === 0) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={true}
      bounces={true}
    >
      <ScreenHeader
        title="Announcements"
        subtitle="Create and manage announcements"
      />

      {/* Create Announcement */}
      <View style={[styles.createSection, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name="create" size={20} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>New Announcement</Text>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Title</Text>
          <TextInput
            style={[styles.input, {
              backgroundColor: colors.surfaceElevated,
              color: colors.text,
              borderColor: colors.border,
            }]}
            value={title}
            onChangeText={setTitle}
            placeholder="Enter announcement title"
            placeholderTextColor={colors.textTertiary}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Message</Text>
          <TextInput
            style={[styles.input, styles.textArea, {
              backgroundColor: colors.surfaceElevated,
              color: colors.text,
              borderColor: colors.border,
            }]}
            value={message}
            onChangeText={setMessage}
            placeholder="Enter announcement message"
            placeholderTextColor={colors.textTertiary}
            multiline
            textAlignVertical="top"
          />
        </View>

        <Button
          title="Publish Announcement"
          variant="primary"
          onPress={handlePublish}
          icon={<Ionicons name="send" size={16} color="#FFFFFF" />}
          style={{ marginTop: 4 }}
        />
      </View>

      {/* Published Announcements */}
      <View style={styles.publishedHeader}>
        <Ionicons name="megaphone" size={20} color={colors.primary} />
        <Text style={[styles.publishedTitle, { color: colors.text }]}>
          Published ({announcementsList.length})
        </Text>
      </View>

      {announcementsList.map((announcement) => (
        <View
          key={announcement.id}
          style={[styles.announcementCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <View style={styles.cardHeader}>
            <View style={[styles.announcementIcon, { backgroundColor: `${colors.primary}15` }]}>
              <Ionicons name="megaphone" size={18} color={colors.primary} />
            </View>
            <View style={styles.cardHeaderText}>
              <Text style={[styles.announcementTitle, { color: colors.text }]}>
                {announcement.title}
              </Text>
              <View style={styles.metaRow}>
                <Ionicons name="person-outline" size={12} color={colors.textTertiary} />
                <Text style={[styles.metaText, { color: colors.textTertiary }]}>
                  {announcement.author}
                </Text>
                <Text style={[styles.metaDot, { color: colors.textTertiary }]}>•</Text>
                <Ionicons name="time-outline" size={12} color={colors.textTertiary} />
                <Text style={[styles.metaText, { color: colors.textTertiary }]}>
                  {formatDate(announcement.publishedAt)}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => handleDelete(announcement.id)}
              style={[styles.deleteBtn, { backgroundColor: `${colors.error}10` }]}
            >
              <Ionicons name="trash-outline" size={16} color={colors.error} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.announcementMessage, { color: colors.textSecondary }]}>
            {announcement.message}
          </Text>
        </View>
      ))}
    </ScrollView>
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
  createSection: {
    borderRadius: SIZES.radiusLg,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: SIZES.lg,
    ...FONTS.semiBold,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: SIZES.sm,
    ...FONTS.medium,
    marginBottom: 6,
  },
  input: {
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: SIZES.md,
    ...FONTS.regular,
  },
  textArea: {
    minHeight: 100,
    paddingTop: 12,
  },
  publishedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  publishedTitle: {
    fontSize: SIZES.lg,
    ...FONTS.semiBold,
  },
  announcementCard: {
    borderRadius: SIZES.radiusLg,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 12,
  },
  announcementIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardHeaderText: {
    flex: 1,
  },
  announcementTitle: {
    fontSize: SIZES.base,
    ...FONTS.semiBold,
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: SIZES.xs,
    ...FONTS.regular,
  },
  metaDot: {
    fontSize: SIZES.xs,
    marginHorizontal: 2,
  },
  deleteBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  announcementMessage: {
    fontSize: SIZES.md,
    ...FONTS.regular,
    lineHeight: 22,
  },
});

export default AnnouncementsScreen;
