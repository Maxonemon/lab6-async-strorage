// ...existing code...
import React, { createContext, useEffect, useState } from 'react';
import {
  View,
  Text,
  Button,
  ActivityIndicator,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { getCredential } from '@/lib/authService';
import { getSetting, saveSetting } from '@/lib/settingsService';
import {
  createCategory,
  getAllCategories,
  updatecategories as dbUpdateCategory,
  deleteCategories as dbDeleteCategory,
} from '@/lib/dbService';

export const ThemeContext = createContext<{ theme: 'light' | 'dark'; toggle: () => void }>({
  theme: 'light',
  toggle: () => {},
});

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [loading, setLoading] = useState(true);
  const [unlocked, setUnlocked] = useState(false);

  // categories state
  const [categories, setCategories] = useState<Array<any>>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState('');
  const [editingDescription, setEditingDescription] = useState('');

  useEffect(() => {
    (async () => {
      const saved = await getSetting<'light' | 'dark'>('theme', 'light');
      if (saved) setTheme(saved);
    })();
  }, []);

  const toggle = async () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    await saveSetting('theme', next);
  };

  useEffect(() => {
    (async () => {
      const token = await getCredential('apiToken'); // or 'appPin'
      setUnlocked(!!token);
      setLoading(false);
      if (token) await loadCategories();
    })();
  }, []);

  const loadCategories = async () => {
    try {
      const rows = await getAllCategories();
      setCategories(rows || []);
    } catch (e) {
      console.error('loadCategories', e);
    }
  };

  const handleAdd = async () => {
    if (!name.trim()) {
      Alert.alert('Validation', 'Name is required');
      return;
    }
    try {
      await createCategory({ name: name.trim(), description: description.trim() });
      setName('');
      setDescription('');
      await loadCategories();
    } catch (e) {
      console.error('createCategory', e);
      Alert.alert('Error', 'Could not create category');
    }
  };

  const startEdit = (item: any) => {
    setEditingId(item.id);
    setEditingName(item.name);
    setEditingDescription(item.description ?? '');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditingName('');
    setEditingDescription('');
  };

  const saveEdit = async () => {
    if (!editingId) return;
    if (!editingName.trim()) {
      Alert.alert('Validation', 'Name is required');
      return;
    }
    try {
      await dbUpdateCategory(editingId, editingName.trim(), editingDescription.trim());
      cancelEdit();
      await loadCategories();
    } catch (e) {
      console.error('updateCategory', e);
      Alert.alert('Error', 'Could not update category');
    }
  };

  const handleDelete = (id: number) => {
    Alert.alert('Delete', 'Remove this category?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await dbDeleteCategory(id);
            await loadCategories();
          } catch (e) {
            console.error('deleteCategory', e);
            Alert.alert('Error', 'Could not delete category');
          }
        },
      },
    ]);
  };

  if (loading) return <View style={styles.center}><ActivityIndicator /></View>;

  if (!unlocked)
    return (
      <View style={[styles.center, theme === 'light' ? styles.lightBg : styles.darkBg]}>
        <Text style={theme === 'light' ? styles.lightText : styles.darkText}>Locked — show login / PIN screen</Text>
      </View>
    );

  return (
    <ThemeContext.Provider value={{ theme, toggle }}>
      <View style={[styles.container, theme === 'light' ? styles.lightBg : styles.darkBg]}>
        <Text style={[styles.title, theme === 'light' ? styles.lightText : styles.darkText]}>Categories</Text>

        {/* Add new category */}
        <View style={styles.formRow}>
          <TextInput
            placeholder="Name"
            value={name}
            onChangeText={setName}
            style={[styles.input, theme === 'light' ? styles.inputLight : styles.inputDark]}
            placeholderTextColor={theme === 'light' ? '#666' : '#aaa'}
          />
          <TextInput
            placeholder="Description (optional)"
            value={description}
            onChangeText={setDescription}
            style={[styles.input, theme === 'light' ? styles.inputLight : styles.inputDark]}
            placeholderTextColor={theme === 'light' ? '#666' : '#aaa'}
          />
          <Button title="Add" onPress={handleAdd} />
        </View>

        {/* Editing row */}
        {editingId ? (
          <View style={styles.editRow}>
            <Text style={theme === 'light' ? styles.lightText : styles.darkText}>Editing #{editingId}</Text>
            <TextInput
              value={editingName}
              onChangeText={setEditingName}
              style={[styles.input, theme === 'light' ? styles.inputLight : styles.inputDark]}
              placeholder="Name"
              placeholderTextColor={theme === 'light' ? '#666' : '#aaa'}
            />
            <TextInput
              value={editingDescription}
              onChangeText={setEditingDescription}
              style={[styles.input, theme === 'light' ? styles.inputLight : styles.inputDark]}
              placeholder="Description"
              placeholderTextColor={theme === 'light' ? '#666' : '#aaa'}
            />
            <View style={styles.rowButtons}>
              <Button title="Save" onPress={saveEdit} />
              <Button title="Cancel" onPress={cancelEdit} />
            </View>
          </View>
        ) : null}

        {/* List */}
        <FlatList
          data={categories}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <View style={styles.itemRow}>
              <View style={{ flex: 1 }}>
                <Text style={theme === 'light' ? styles.lightText : styles.darkText}>{item.name}</Text>
                {item.description ? <Text style={styles.small}>{item.description}</Text> : null}
              </View>
              <TouchableOpacity onPress={() => startEdit(item)} style={styles.actionButton}>
                <Text style={styles.actionText}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.actionButton}>
                <Text style={[styles.actionText, { color: 'red' }]}>Delete</Text>
              </TouchableOpacity>
            </View>
          )}
          ListEmptyComponent={<Text style={theme === 'light' ? styles.lightText : styles.darkText}>No categories yet</Text>}
        />

        <View style={styles.footer}>
          <Button title={`Toggle theme (${theme})`} onPress={toggle} />
        </View>
      </View>
    </ThemeContext.Provider>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  container: { flex: 1, padding: 16 },
  title: { fontSize: 20, fontWeight: '600', marginBottom: 8 },
  formRow: { marginBottom: 12 },
  editRow: { marginBottom: 12, borderTopWidth: 1, paddingTop: 8 },
  input: { borderWidth: 1, padding: 8, marginBottom: 8, borderRadius: 4 },
  inputLight: { borderColor: '#ccc', color: '#000', backgroundColor: '#fff' },
  inputDark: { borderColor: '#444', color: '#fff', backgroundColor: '#222' },
  itemRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderColor: '#eee' },
  actionButton: { paddingHorizontal: 8, paddingVertical: 4 },
  actionText: { color: '#007aff' },
  small: { fontSize: 12, color: '#666' },
  rowButtons: { flexDirection: 'row', justifyContent: 'space-between' },
  footer: { marginTop: 12 },
  lightBg: { backgroundColor: '#fff' },
  darkBg: { backgroundColor: '#111' },
  lightText: { color: '#000' },
  darkText: { color: '#fff' },
});