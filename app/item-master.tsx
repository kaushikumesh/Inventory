import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import { API_ENDPOINTS } from "../config/api";

interface Item {
  id: number;
  item_name: string;
  category: string;
  db_id?: number; // Original database ID
}

export default function ItemMaster() {
  const router = useRouter();
  const [previewData, setPreviewData] = useState<Item[]>([]);
  const [allItems, setAllItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState<any>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarAnim] = useState(new Animated.Value(0));
  
  // Form states
  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState("");
  const [editingItem, setEditingItem] = useState<Item | null>(null);

  // Fetch items from database on load
  useEffect(() => {
    fetchItemsFromDatabase();
  }, []);

  const fetchItemsFromDatabase = async () => {
    try {
      const response = await fetch(API_ENDPOINTS.GET_ITEMS);
      const data = await response.json();
      console.log("Raw data from database:", data.items);
      
      if (data.success && data.items) {
        // Keep original DB ID and add display ID
        const itemsWithResetIds = data.items.map((item: any, index: number) => ({
          ...item,
          db_id: item.id, // Store original database ID
          id: index + 1   // Display ID starting from 1
        }));
        console.log("Processed items with IDs:", itemsWithResetIds);
        setAllItems(itemsWithResetIds);
      }
    } catch (error) {
      console.log("Could not fetch items from database");
    }
  };

  // Add new item
  const handleAddItem = async () => {
    if (!itemName.trim() || !category.trim()) {
      Alert.alert("Error", "Please fill all fields");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(API_ENDPOINTS.ADD_ITEM, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          item_name: itemName.trim(),
          category: category.trim()
        }),
      });

      const data = await response.json();

      if (data.success) {
        await fetchItemsFromDatabase();
        setShowAddModal(false);
        setItemName("");
        setCategory("");
        Alert.alert("Success", "Item added successfully!");
      } else {
        Alert.alert("Error", data.message);
      }
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  // Edit item
  const handleEditItem = async () => {
    if (!editingItem || !itemName.trim() || !category.trim()) {
      Alert.alert("Error", "Please fill all fields");
      return;
    }

    setLoading(true);
    try {
      const dbId = editingItem.db_id || editingItem.id;
      
      const response = await fetch(`${API_ENDPOINTS.UPDATE_ITEM}/${dbId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          item_name: itemName.trim(),
          category: category.trim()
        }),
      });

      const data = await response.json();

      if (data.success) {
        await fetchItemsFromDatabase();
        setShowEditModal(false);
        setEditingItem(null);
        setItemName("");
        setCategory("");
        Alert.alert("Success", "Item updated successfully!");
      } else {
        Alert.alert("Error", data.message);
      }
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  // Delete item
  const handleDeleteItem = (item: Item) => {
    const dbId = item.db_id || item.id;
    
    console.log("=== DELETE ITEM DEBUG ===");
    console.log("Item object:", JSON.stringify(item));
    console.log("Display ID:", item.id);
    console.log("Database ID (db_id):", item.db_id);
    console.log("Using DB ID:", dbId);
    console.log("Delete URL will be:", `${API_ENDPOINTS.DELETE_ITEM}/${dbId}`);
    
    if (Platform.OS === 'web') {
      // Web ke liye confirm dialog
      const confirmed = window.confirm(`Are you sure you want to delete "${item.item_name}"?`);
      if (confirmed) {
        performDelete(dbId, item.item_name);
      }
    } else {
      // Mobile ke liye Alert
      Alert.alert(
        "Confirm Delete",
        `Are you sure you want to delete "${item.item_name}"?`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Delete",
            style: "destructive",
            onPress: () => performDelete(dbId, item.item_name),
          },
        ]
      );
    }
  };

  // Separate function for actual delete operation
  const performDelete = async (dbId: number, itemName: string) => {
    console.log("=== PERFORMING DELETE ===");
    console.log("DB ID:", dbId);
    
    setLoading(true);
    try {
      const deleteUrl = `${API_ENDPOINTS.DELETE_ITEM}/${dbId}`;
      console.log("Calling DELETE:", deleteUrl);
      
      const response = await fetch(deleteUrl, {
        method: "DELETE",
      });

      console.log("Response status:", response.status);
      const data = await response.json();
      console.log("Response data:", JSON.stringify(data));

      if (data.success) {
        console.log("Delete successful, refreshing list...");
        await fetchItemsFromDatabase();
        Alert.alert("Success", "Item deleted successfully!");
      } else {
        console.error("Delete failed:", data.message);
        Alert.alert("Error", data.message || "Failed to delete item");
      }
    } catch (error: any) {
      console.error("Delete error:", error);
      Alert.alert("Error", error.message || "Network error");
    } finally {
      setLoading(false);
    }
  };

  // Open edit modal
  const openEditModal = (item: Item) => {
    setEditingItem(item);
    setItemName(item.item_name);
    setCategory(item.category);
    setShowEditModal(true);
  };

  const toggleSidebar = () => {
    const toValue = sidebarOpen ? 0 : 1;
    Animated.spring(sidebarAnim, {
      toValue,
      useNativeDriver: true,
      friction: 8,
      tension: 40,
    }).start();
    setSidebarOpen(!sidebarOpen);
  };

  // Import - Choose Excel File
  const handleImport = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: Platform.OS === 'web' 
          ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
          : "*/*",
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || result.type === 'cancel') return;

      let file;
      if (result.assets && result.assets.length > 0) {
        file = result.assets[0];
      } else if (result.uri) {
        file = result;
      } else {
        Alert.alert("Error", "No file selected");
        return;
      }

      const fileName = file.name || '';
      if (!fileName.endsWith('.xlsx') && !fileName.endsWith('.xls')) {
        Alert.alert("Error", "Please select an Excel file");
        return;
      }
      
      setSelectedFile(file);
      await generatePreview(file);
    } catch (error: any) {
      Alert.alert("Error", `Failed to pick file: ${error.message}`);
    }
  };

  // Generate Preview
  const generatePreview = async (file: any) => {
    setLoading(true);
    try {
      if (Platform.OS === 'web') {
        const formData = new FormData();
        const response = await fetch(file.uri);
        const blob = await response.blob();
        formData.append("file", blob, file.name);

        const uploadResponse = await fetch(API_ENDPOINTS.PARSE_EXCEL, {
          method: "POST",
          body: formData,
        });

        const data = await uploadResponse.json();
        if (data.success) {
          // Reset IDs to start from 1 for preview
          const itemsWithResetIds = data.items.map((item: any, index: number) => ({
            ...item,
            id: index + 1
          }));
          setPreviewData(itemsWithResetIds);
          setShowPreviewModal(true);
        } else {
          Alert.alert("Error", data.message);
        }
      } else {
        return new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          
          xhr.onload = () => {
            try {
              const data = JSON.parse(xhr.responseText);
              if (data.success) {
                // Reset IDs to start from 1 for preview
                const itemsWithResetIds = data.items.map((item: any, index: number) => ({
                  ...item,
                  id: index + 1
                }));
                setPreviewData(itemsWithResetIds);
                setShowPreviewModal(true);
                resolve(data);
              } else {
                Alert.alert("Error", data.message);
                reject(new Error(data.message));
              }
            } catch (error: any) {
              Alert.alert("Error", "Failed to parse response");
              reject(error);
            }
            setLoading(false);
          };

          xhr.onerror = () => {
            Alert.alert("Error", "Network error");
            setLoading(false);
            reject(new Error("Network error"));
          };

          const formData = new FormData();
          formData.append("file", {
            uri: file.uri,
            type: file.mimeType || "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            name: file.name || "file.xlsx",
          } as any);

          xhr.open("POST", API_ENDPOINTS.PARSE_EXCEL);
          xhr.send(formData);
        });
      }
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  // Confirm and Upload to Database
  const handleConfirmUpload = async () => {
    if (previewData.length === 0) return;

    setUploading(true);
    try {
      const itemsToUpload = previewData.map(item => ({
        item_name: item.item_name,
        category: item.category
      }));

      const response = await fetch(API_ENDPOINTS.UPLOAD_ITEMS, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: itemsToUpload }),
      });

      const data = await response.json();

      if (data.success) {
        // Refresh data from database
        await fetchItemsFromDatabase();
        
        setShowPreviewModal(false);
        setPreviewData([]);
        setSelectedFile(null);
        
        if (data.duplicateCount > 0) {
          Alert.alert(
            "Success", 
            `${data.insertedCount} new items added.\n${data.duplicateCount} duplicates skipped.`
          );
        } else {
          Alert.alert("Success", `${data.insertedCount} items uploaded!`);
        }
      } else {
        Alert.alert("Error", data.message);
      }
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setUploading(false);
    }
  };

  // Export - Download all items as CSV
  const handleExport = async () => {
    if (allItems.length === 0) {
      Alert.alert("Info", "No data to export");
      return;
    }

    setLoading(true);
    try {
      let csvContent = "ID,Item Name,Category\n";
      allItems.forEach((item) => {
        csvContent += `${item.id},"${item.item_name}","${item.category}"\n`;
      });

      if (Platform.OS === 'web') {
        // Web export
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `items_export_${Date.now()}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        Alert.alert("Success", "File downloaded!");
      } else {
        // Mobile export - using legacy API
        const FileSystem = require('expo-file-system/legacy');
        const Sharing = require('expo-sharing');
        
        const fileName = `items_export_${Date.now()}.csv`;
        const fileUri = `${FileSystem.documentDirectory}${fileName}`;

        console.log("Creating CSV file at:", fileUri);
        
        // Write file using legacy API
        await FileSystem.writeAsStringAsync(fileUri, csvContent);
        
        console.log("File created successfully");
        
        // Check if sharing is available
        const sharingAvailable = await Sharing.isAvailableAsync();
        
        if (sharingAvailable) {
          console.log("Opening share dialog...");
          await Sharing.shareAsync(fileUri, {
            mimeType: 'text/csv',
            dialogTitle: 'Save Items Export',
          });
        } else {
          Alert.alert("Info", `File saved at: ${fileUri}`);
        }
      }
    } catch (error: any) {
      console.error("Export error:", error);
      Alert.alert("Error", `Export failed: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Sidebar */}
      <Animated.View 
        style={[
          styles.sidebar, 
          { 
            transform: [{ 
              translateX: sidebarAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [-250, 0],
              })
            }] 
          }
        ]}
      >
        <View style={styles.sidebarHeader}>
          <Text style={styles.sidebarTitle}>Menu</Text>
          <TouchableOpacity onPress={toggleSidebar}>
            <Ionicons name="close" size={28} color="#fff" />
          </TouchableOpacity>
        </View>
        
        <TouchableOpacity 
          style={styles.sidebarItem}
          onPress={() => {
            toggleSidebar();
            router.push("/admin-dashboard");
          }}
        >
          <Ionicons name="grid-outline" size={24} color="#fff" />
          <Text style={styles.sidebarItemText}>Dashboard</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.sidebarItem}
          onPress={() => {
            toggleSidebar();
            router.push("/category-master");
          }}
        >
          <Ionicons name="list-outline" size={24} color="#fff" />
          <Text style={styles.sidebarItemText}>Master</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Overlay */}
      {sidebarOpen && (
        <TouchableOpacity 
          style={styles.overlay} 
          activeOpacity={1} 
          onPress={toggleSidebar}
        />
      )}

      {/* Header with Import/Export */}
      <View style={styles.header}>
        <TouchableOpacity onPress={toggleSidebar} style={styles.menuBtn}>
          <Ionicons name="menu" size={28} color="#212529" />
        </TouchableOpacity>
        <Text style={styles.title}>Item Master</Text>
        <View style={styles.actionButtons}>
          <TouchableOpacity 
            style={[styles.headerBtn, styles.addBtn]} 
            onPress={() => setShowAddModal(true)}
          >
            <Ionicons name="add-circle" size={20} color="#fff" />
            <Text style={styles.headerBtnText}>Add</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.headerBtn, styles.importBtn]} 
            onPress={handleImport}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Ionicons name="cloud-upload-outline" size={20} color="#fff" />
                <Text style={styles.headerBtnText}>Import</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.headerBtn, styles.exportBtn]} 
            onPress={handleExport}
          >
            <Ionicons name="cloud-download-outline" size={20} color="#fff" />
            <Text style={styles.headerBtnText}>Export</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Items List */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {allItems.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="folder-open-outline" size={80} color="#ccc" />
            <Text style={styles.emptyText}>No items yet</Text>
            <Text style={styles.emptySubtext}>Import an Excel file to get started</Text>
          </View>
        ) : (
          <View style={styles.tableCard}>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderText, { flex: Platform.OS === 'web' ? 0.5 : 0.3 }]}>ID</Text>
              <Text style={[styles.tableHeaderText, { flex: Platform.OS === 'web' ? 1.2 : 1.4 }]}>Item Name</Text>
              <Text style={[styles.tableHeaderText, { flex: Platform.OS === 'web' ? 1 : 0.8 }]}>Category</Text>
              <Text style={[styles.tableHeaderText, { flex: Platform.OS === 'web' ? 0.8 : 0.5 }]}>Actions</Text>
            </View>
            {allItems.map((item, index) => (
              <View 
                key={`${item.id}-${index}`} 
                style={[styles.tableRow, index % 2 === 0 && styles.evenRow]}
              >
                <Text style={[styles.tableCell, { flex: Platform.OS === 'web' ? 0.5 : 0.3 }]}>{item.id}</Text>
                <Text style={[styles.tableCell, { flex: Platform.OS === 'web' ? 1.2 : 1.4 }]} numberOfLines={2}>{item.item_name}</Text>
                <Text style={[styles.tableCell, { flex: Platform.OS === 'web' ? 1 : 0.8 }]} numberOfLines={1}>{item.category}</Text>
                <View style={[styles.tableCell, { flex: Platform.OS === 'web' ? 0.8 : 0.5, flexDirection: 'row', justifyContent: 'center', gap: Platform.OS === 'web' ? 8 : 4 }]}>
                  <TouchableOpacity 
                    style={styles.editIconBtn}
                    onPress={() => openEditModal(item)}
                  >
                    <Ionicons name="create-outline" size={Platform.OS === 'web' ? 18 : 16} color="#007bff" />
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.deleteIconBtn}
                    onPress={() => handleDeleteItem(item)}
                  >
                    <Ionicons name="trash-outline" size={Platform.OS === 'web' ? 18 : 16} color="#dc3545" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Preview Modal */}
      <Modal
        visible={showPreviewModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowPreviewModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Preview Data</Text>
              <TouchableOpacity onPress={() => setShowPreviewModal(false)}>
                <Ionicons name="close-circle" size={28} color="#666" />
              </TouchableOpacity>
            </View>

            <Text style={styles.previewCount}>{previewData.length} items found</Text>

            <ScrollView style={styles.previewScroll}>
              <View style={styles.previewTable}>
                <View style={styles.previewTableHeader}>
                  <Text style={[styles.previewHeaderText, { flex: 0.5 }]}>ID</Text>
                  <Text style={[styles.previewHeaderText, { flex: 1.5 }]}>Item Name</Text>
                  <Text style={[styles.previewHeaderText, { flex: 1 }]}>Category</Text>
                </View>
                {previewData.map((item, index) => (
                  <View 
                    key={item.id} 
                    style={[styles.previewTableRow, index % 2 === 0 && styles.previewEvenRow]}
                  >
                    <Text style={[styles.previewCell, { flex: 0.5 }]}>{item.id}</Text>
                    <Text style={[styles.previewCell, { flex: 1.5 }]}>{item.item_name}</Text>
                    <Text style={[styles.previewCell, { flex: 1 }]}>{item.category}</Text>
                  </View>
                ))}
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => setShowPreviewModal(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.modalBtn, styles.confirmBtn]}
                onPress={handleConfirmUpload}
                disabled={uploading}
              >
                {uploading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.confirmBtnText}>OK - Upload</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Item Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Item</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Ionicons name="close-circle" size={28} color="#666" />
              </TouchableOpacity>
            </View>

            <View style={styles.formContainer}>
              <View style={styles.formGroup}>
                <Text style={styles.label}>Item Name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter item name"
                  value={itemName}
                  onChangeText={setItemName}
                  autoCapitalize="words"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Category *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter category"
                  value={category}
                  onChangeText={setCategory}
                  autoCapitalize="words"
                />
              </View>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => {
                  setShowAddModal(false);
                  setItemName("");
                  setCategory("");
                }}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.modalBtn, styles.confirmBtn]}
                onPress={handleAddItem}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.confirmBtnText}>Save</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Item Modal */}
      <Modal
        visible={showEditModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowEditModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Item</Text>
              <TouchableOpacity onPress={() => setShowEditModal(false)}>
                <Ionicons name="close-circle" size={28} color="#666" />
              </TouchableOpacity>
            </View>

            <View style={styles.formContainer}>
              <View style={styles.formGroup}>
                <Text style={styles.label}>Item Name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter item name"
                  value={itemName}
                  onChangeText={setItemName}
                  autoCapitalize="words"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Category *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter category"
                  value={category}
                  onChangeText={setCategory}
                  autoCapitalize="words"
                />
              </View>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => {
                  setShowEditModal(false);
                  setEditingItem(null);
                  setItemName("");
                  setCategory("");
                }}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.modalBtn, styles.confirmBtn]}
                onPress={handleEditItem}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.confirmBtnText}>Update</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f9fa",
  },
  sidebar: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 250,
    backgroundColor: "#667eea",
    zIndex: 1000,
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    shadowColor: "#000",
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  sidebarHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.2)",
    marginBottom: 10,
  },
  sidebarTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
  },
  sidebarItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.1)",
  },
  sidebarItemText: {
    fontSize: 16,
    color: "#fff",
    marginLeft: 16,
    fontWeight: "500",
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    zIndex: 999,
  },
  header: {
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#e9ecef",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  menuBtn: {
    padding: 8,
    marginRight: 8,
  },
  title: {
    fontSize: Platform.OS === 'web' ? 24 : 20,
    fontWeight: "bold",
    color: "#212529",
    flex: 1,
  },
  actionButtons: {
    flexDirection: "row",
    gap: 6,
    flexWrap: "wrap",
  },
  headerBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Platform.OS === 'web' ? 16 : 10,
    paddingVertical: Platform.OS === 'web' ? 10 : 8,
    borderRadius: 6,
    gap: Platform.OS === 'web' ? 6 : 4,
    minWidth: Platform.OS === 'web' ? 'auto' : 70,
  },
  addBtn: {
    backgroundColor: "#007bff",
  },
  importBtn: {
    backgroundColor: "#28a745",
  },
  exportBtn: {
    backgroundColor: "#17a2b8",
  },
  headerBtnText: {
    color: "#fff",
    fontSize: Platform.OS === 'web' ? 14 : 11,
    fontWeight: "600",
  },
  content: {
    flex: 1,
    padding: Platform.OS === 'web' ? 20 : 12,
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: Platform.OS === 'web' ? 100 : 60,
  },
  emptyText: {
    fontSize: Platform.OS === 'web' ? 20 : 18,
    fontWeight: "600",
    color: "#6c757d",
    marginTop: 20,
    textAlign: "center",
  },
  emptySubtext: {
    fontSize: Platform.OS === 'web' ? 14 : 13,
    color: "#adb5bd",
    marginTop: 8,
    textAlign: "center",
  },
  tableCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#495057",
    paddingVertical: Platform.OS === 'web' ? 16 : 12,
    paddingHorizontal: Platform.OS === 'web' ? 12 : 8,
  },
  tableHeaderText: {
    color: "#fff",
    fontSize: Platform.OS === 'web' ? 14 : 12,
    fontWeight: "bold",
    textAlign: "center",
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: Platform.OS === 'web' ? 14 : 10,
    paddingHorizontal: Platform.OS === 'web' ? 12 : 8,
    borderBottomWidth: 1,
    borderBottomColor: "#e9ecef",
    alignItems: "center",
  },
  evenRow: {
    backgroundColor: "#f8f9fa",
  },
  tableCell: {
    fontSize: Platform.OS === 'web' ? 14 : 12,
    color: "#495057",
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 16,
    width: "100%",
    maxWidth: 600,
    maxHeight: "80%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#e9ecef",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#212529",
  },
  previewCount: {
    fontSize: 14,
    color: "#6c757d",
    paddingHorizontal: 20,
    paddingTop: 12,
    fontWeight: "600",
  },
  previewScroll: {
    maxHeight: 400,
    padding: 20,
  },
  previewTable: {
    borderRadius: 8,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#dee2e6",
  },
  previewTableHeader: {
    flexDirection: "row",
    backgroundColor: "#667eea",
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  previewHeaderText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "bold",
    textAlign: "center",
  },
  previewTableRow: {
    flexDirection: "row",
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#e9ecef",
  },
  previewEvenRow: {
    backgroundColor: "#f8f9fa",
  },
  previewCell: {
    fontSize: 13,
    color: "#495057",
    textAlign: "center",
  },
  modalActions: {
    flexDirection: "row",
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: "#e9ecef",
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: "center",
  },
  cancelBtn: {
    backgroundColor: "#6c757d",
  },
  cancelBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  confirmBtn: {
    backgroundColor: "#28a745",
  },
  confirmBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  editIconBtn: {
    padding: Platform.OS === 'web' ? 6 : 4,
  },
  deleteIconBtn: {
    padding: Platform.OS === 'web' ? 6 : 4,
  },
  formContainer: {
    padding: 20,
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#495057",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ced4da",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: "#fff",
  },
});
