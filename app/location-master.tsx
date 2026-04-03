import { Ionicons } from "@expo/vector-icons";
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

interface Location {
  id: number;
  location_name: string;
  location_code: string;
  db_id?: number; // Original database ID
}

export default function LocationMaster() {
  const router = useRouter();
  const [allLocations, setAllLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [locationName, setLocationName] = useState("");
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    fetchLocationsFromDatabase();
  }, []);

  const fetchLocationsFromDatabase = async () => {
    setLoading(true);
    try {
      const response = await fetch(API_ENDPOINTS.GET_LOCATIONS);
      const data = await response.json();
      if (data.success && data.items) {
        // Keep original DB ID and add display ID
        const locationsWithResetIds = data.items.map((location: any, index: number) => ({
          ...location,
          db_id: location.id, // Store original database ID
          id: index + 1       // Display ID starting from 1
        }));
        setAllLocations(locationsWithResetIds);
      }
    } catch (error) {
      console.log("Could not fetch locations from database");
    } finally {
      setLoading(false);
    }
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

  const handleAddLocation = async () => {
    if (!locationName.trim()) {
      Alert.alert("Error", "Please enter location name");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(API_ENDPOINTS.ADD_LOCATION, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          location_name: locationName.trim()
        }),
      });

      const data = await response.json();

      if (data.success) {
        await fetchLocationsFromDatabase();
        setShowAddModal(false);
        setLocationName("");
        Alert.alert("Success", "Location added successfully!");
      } else {
        Alert.alert("Error", data.message);
      }
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  // Edit location
  const handleEditLocation = async () => {
    if (!editingLocation || !locationName.trim()) {
      Alert.alert("Error", "Please enter location name");
      return;
    }

    setLoading(true);
    try {
      const dbId = editingLocation.db_id || editingLocation.id;
      
      const response = await fetch(`${API_ENDPOINTS.UPDATE_LOCATION}/${dbId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          location_name: locationName.trim()
        }),
      });

      const data = await response.json();

      if (data.success) {
        await fetchLocationsFromDatabase();
        setShowEditModal(false);
        setEditingLocation(null);
        setLocationName("");
        Alert.alert("Success", "Location updated successfully!");
      } else {
        Alert.alert("Error", data.message);
      }
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  // Delete location
  const handleDeleteLocation = (location: Location) => {
    const dbId = location.db_id || location.id;
    
    console.log("=== DELETE LOCATION DEBUG ===");
    console.log("Location object:", JSON.stringify(location));
    console.log("Display ID:", location.id);
    console.log("Database ID (db_id):", location.db_id);
    console.log("Using DB ID:", dbId);
    console.log("Delete URL will be:", `${API_ENDPOINTS.DELETE_LOCATION}/${dbId}`);
    
    if (Platform.OS === 'web') {
      // Web ke liye confirm dialog
      const confirmed = window.confirm(`Are you sure you want to delete "${location.location_name}"?`);
      if (confirmed) {
        performDeleteLocation(dbId, location.location_name);
      }
    } else {
      // Mobile ke liye Alert
      Alert.alert(
        "Confirm Delete",
        `Are you sure you want to delete "${location.location_name}"?`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Delete",
            style: "destructive",
            onPress: () => performDeleteLocation(dbId, location.location_name),
          },
        ]
      );
    }
  };

  // Separate function for actual delete operation
  const performDeleteLocation = async (dbId: number, locationName: string) => {
    console.log("=== PERFORMING DELETE ===");
    console.log("DB ID:", dbId);
    
    setLoading(true);
    try {
      const deleteUrl = `${API_ENDPOINTS.DELETE_LOCATION}/${dbId}`;
      console.log("Calling DELETE:", deleteUrl);
      
      const response = await fetch(deleteUrl, {
        method: "DELETE",
      });

      console.log("Response status:", response.status);
      const data = await response.json();
      console.log("Response data:", JSON.stringify(data));

      if (data.success) {
        console.log("Delete successful, refreshing list...");
        await fetchLocationsFromDatabase();
        Alert.alert("Success", "Location deleted successfully!");
      } else {
        console.error("Delete failed:", data.message);
        Alert.alert("Error", data.message || "Failed to delete location");
      }
    } catch (error: any) {
      console.error("Delete error:", error);
      Alert.alert("Error", error.message || "Network error");
    } finally {
      setLoading(false);
    }
  };

  // Open edit modal
  const openEditModal = (location: Location) => {
    setEditingLocation(location);
    setLocationName(location.location_name);
    setShowEditModal(true);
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

      {/* Header with Add Button */}
      <View style={styles.header}>
        <TouchableOpacity onPress={toggleSidebar} style={styles.menuBtn}>
          <Ionicons name="menu" size={28} color="#212529" />
        </TouchableOpacity>
        <Text style={styles.title}>Location Master</Text>
        <TouchableOpacity 
          style={styles.addBtn} 
          onPress={() => setShowAddModal(true)}
        >
          <Ionicons name="add-circle" size={24} color="#fff" />
          <Text style={styles.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      {/* Locations List */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#667eea" />
            <Text style={styles.loadingText}>Loading...</Text>
          </View>
        ) : allLocations.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="location-outline" size={80} color="#ccc" />
            <Text style={styles.emptyText}>No locations yet</Text>
            <Text style={styles.emptySubtext}>Click Add button to create a location</Text>
          </View>
        ) : (
          <View style={styles.tableCard}>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderText, { flex: 0.5 }]}>Sr No.</Text>
              <Text style={[styles.tableHeaderText, { flex: 1.5 }]}>Location Name</Text>
              <Text style={[styles.tableHeaderText, { flex: 0.8 }]}>Actions</Text>
            </View>
            {allLocations.map((location, index) => (
              <View 
                key={`${location.id}-${index}`} 
                style={[styles.tableRow, index % 2 === 0 && styles.evenRow]}
              >
                <Text style={[styles.tableCell, { flex: 0.5 }]}>{location.id}</Text>
                <Text style={[styles.tableCell, { flex: 1.5 }]}>{location.location_name}</Text>
                <View style={[styles.tableCell, { flex: 0.8, flexDirection: 'row', justifyContent: 'center', gap: 8 }]}>
                  <TouchableOpacity 
                    style={styles.editIconBtn}
                    onPress={() => openEditModal(location)}
                  >
                    <Ionicons name="create-outline" size={18} color="#007bff" />
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.deleteIconBtn}
                    onPress={() => handleDeleteLocation(location)}
                  >
                    <Ionicons name="trash-outline" size={18} color="#dc3545" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Add Location Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Location</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Ionicons name="close-circle" size={28} color="#666" />
              </TouchableOpacity>
            </View>

            <View style={styles.formContainer}>
              <View style={styles.formGroup}>
                <Text style={styles.label}>Sr No.</Text>
                <View style={styles.disabledInput}>
                  <Text style={styles.disabledText}>{allLocations.length + 1}</Text>
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Location Name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter location name"
                  value={locationName}
                  onChangeText={setLocationName}
                  autoCapitalize="words"
                />
              </View>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => {
                  setShowAddModal(false);
                  setLocationName("");
                }}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.modalBtn, styles.saveBtn]}
                onPress={handleAddLocation}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.saveBtnText}>Save</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Location Modal */}
      <Modal
        visible={showEditModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowEditModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Location</Text>
              <TouchableOpacity onPress={() => setShowEditModal(false)}>
                <Ionicons name="close-circle" size={28} color="#666" />
              </TouchableOpacity>
            </View>

            <View style={styles.formContainer}>
              <View style={styles.formGroup}>
                <Text style={styles.label}>Location Name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter location name"
                  value={locationName}
                  onChangeText={setLocationName}
                  autoCapitalize="words"
                />
              </View>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => {
                  setShowEditModal(false);
                  setEditingLocation(null);
                  setLocationName("");
                }}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.modalBtn, styles.saveBtn]}
                onPress={handleEditLocation}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.saveBtnText}>Update</Text>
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
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  sidebar: {
    position: "absolute", left: 0, top: 0, bottom: 0, width: 250,
    backgroundColor: "#667eea", zIndex: 1000, paddingTop: 50,
    shadowColor: "#000", shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 10,
  },
  sidebarHeader: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 20, paddingBottom: 20, borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.2)", marginBottom: 10,
  },
  sidebarTitle: { fontSize: 24, fontWeight: "bold", color: "#fff" },
  sidebarItem: {
    flexDirection: "row", alignItems: "center", paddingVertical: 16,
    paddingHorizontal: 20, borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.1)",
  },
  sidebarItemText: { fontSize: 16, color: "#fff", marginLeft: 16, fontWeight: "500" },
  overlay: {
    position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.5)", zIndex: 999,
  },
  header: {
    backgroundColor: "#fff", padding: 20, paddingTop: Platform.OS === 'ios' ? 50 : 20,
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    borderBottomWidth: 1, borderBottomColor: "#e9ecef",
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1, shadowRadius: 4, elevation: 3,
  },
  menuBtn: { padding: 8, marginRight: 12 },
  title: { fontSize: 24, fontWeight: "bold", color: "#212529", flex: 1 },
  addBtn: {
    flexDirection: "row", alignItems: "center", backgroundColor: "#28a745",
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6, gap: 4,
  },
  addBtnText: { color: "#fff", fontSize: 12, fontWeight: "600" },
  content: { flex: 1, padding: 16 },
  loadingContainer: {
    flex: 1, justifyContent: "center", alignItems: "center", paddingVertical: 100,
  },
  loadingText: { fontSize: 16, color: "#6c757d", marginTop: 12 },
  emptyState: {
    flex: 1, justifyContent: "center", alignItems: "center", paddingVertical: 100,
  },
  emptyText: { fontSize: 20, fontWeight: "600", color: "#6c757d", marginTop: 20 },
  emptySubtext: { fontSize: 14, color: "#adb5bd", marginTop: 8 },
  tableCard: {
    backgroundColor: "#fff", borderRadius: 12, overflow: "hidden",
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1, shadowRadius: 8, elevation: 3,
  },
  tableHeader: {
    flexDirection: "row", backgroundColor: "#495057",
    paddingVertical: 16, paddingHorizontal: 12,
  },
  tableHeaderText: {
    color: "#fff", fontSize: 14, fontWeight: "bold", textAlign: "center",
  },
  tableRow: {
    flexDirection: "row", paddingVertical: 14, paddingHorizontal: 12,
    borderBottomWidth: 1, borderBottomColor: "#e9ecef",
  },
  evenRow: { backgroundColor: "#f8f9fa" },
  tableCell: { fontSize: 14, color: "#495057", textAlign: "center" },
  modalOverlay: {
    flex: 1, backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center", alignItems: "center", padding: 20,
  },
  modalContent: {
    backgroundColor: "#fff", borderRadius: 16, width: "100%",
    maxWidth: 500, shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3,
    shadowRadius: 12, elevation: 10,
  },
  modalHeader: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    padding: 20, borderBottomWidth: 1, borderBottomColor: "#e9ecef",
  },
  modalTitle: { fontSize: 20, fontWeight: "bold", color: "#212529" },
  formContainer: { padding: 20 },
  formGroup: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: "600", color: "#495057", marginBottom: 8 },
  input: {
    borderWidth: 1, borderColor: "#ced4da", borderRadius: 8,
    padding: 12, fontSize: 16, backgroundColor: "#fff",
  },
  disabledInput: {
    borderWidth: 1, borderColor: "#e9ecef", borderRadius: 8,
    padding: 12, backgroundColor: "#f8f9fa",
  },
  disabledText: { fontSize: 16, color: "#6c757d", fontWeight: "600" },
  modalActions: {
    flexDirection: "row", padding: 20, gap: 12,
    borderTopWidth: 1, borderTopColor: "#e9ecef",
  },
  modalBtn: {
    flex: 1, paddingVertical: 14, borderRadius: 8, alignItems: "center",
  },
  cancelBtn: { backgroundColor: "#6c757d" },
  cancelBtnText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  saveBtn: { backgroundColor: "#28a745" },
  saveBtnText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  editIconBtn: {
    padding: 6,
  },
  deleteIconBtn: {
    padding: 6,
  },
});
