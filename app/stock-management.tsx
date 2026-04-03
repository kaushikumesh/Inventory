import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    SafeAreaView,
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
}

interface StockRecord {
  id: number;
  item_id: number;
  item_name: string;
  category: string;
  quantity: number;
  created_at: string;
}

export default function StockManagement() {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [stockRecords, setStockRecords] = useState<StockRecord[]>([]);

  const [loading, setLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  
  // Form states
  const [selectedItem, setSelectedItem] = useState<number | null>(null);
  const [quantity, setQuantity] = useState("");
  const [showItemDropdown, setShowItemDropdown] = useState(false);

  useEffect(() => {
    fetchItems();
    fetchStockRecords();
  }, []);

  const fetchItems = async () => {
    try {
      const response = await fetch(API_ENDPOINTS.GET_ITEMS);
      const data = await response.json();
      
      if (data.success) {
        setItems(data.items || []);
      } else {
        Alert.alert("Error", "Could not load items");
      }
    } catch (error) {
      console.error("Fetch items error:", error);
      Alert.alert("Error", "Network error while loading items");
    }
  };

  const fetchStockRecords = async () => {
    setLoading(true);
    try {
      const response = await fetch(API_ENDPOINTS.GET_STOCK);
      const data = await response.json();
      
      if (data.success) {
        // Transform backend data to match frontend interface
        const transformedRecords = data.stock.map((record: any) => ({
          id: record.id,
          item_id: record.item_id,
          item_name: record.item_name,
          category: record.category,
          quantity: record.quantity,
          created_at: record.created_at
        }));
        
        setStockRecords(transformedRecords);
      } else {
        Alert.alert("Error", "Could not load stock records");
      }
    } catch (error) {
      console.error("Fetch stock records error:", error);
      Alert.alert("Error", "Network error while loading stock records");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveStock = async () => {
    if (!selectedItem || !quantity || quantity.trim() === "") {
      Alert.alert("Error", "Please select an item and enter quantity");
      return;
    }

    const quantityNum = parseInt(quantity);
    if (isNaN(quantityNum) || quantityNum <= 0) {
      Alert.alert("Error", "Please enter a valid quantity (positive number)");
      return;
    }

    setSubmitLoading(true);
    try {
      const response = await fetch(API_ENDPOINTS.ADD_STOCK, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item_id: selectedItem,
          quantity: quantityNum,
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        Alert.alert("Success", "Stock added successfully");
        
        // Reset form
        setSelectedItem(null);
        setQuantity("");
        
        // Refresh stock records
        fetchStockRecords();
      } else {
        Alert.alert("Error", data.message || "Failed to add stock");
      }
    } catch (error) {
      Alert.alert("Error", "Network error");
    } finally {
      setSubmitLoading(false);
    }
  };

  const getSelectedItemName = () => {
    const item = items.find(item => item.id === selectedItem);
    return item ? `${item.item_name} (${item.category})` : "Select Item";
  };

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString();
    } catch {
      return "N/A";
    }
  };

  if (loading && stockRecords.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Stock Management</Text>
          <View style={{ width: 24 }} />
        </View>
        
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading stock data...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Stock Management</Text>
        <TouchableOpacity onPress={fetchStockRecords} style={styles.refreshBtn}>
          <Ionicons name="refresh" size={20} color="#333" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {/* Add Stock Form */}
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Add Stock</Text>
          
          {/* Item Selection */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Select Item</Text>
            <TouchableOpacity 
              style={styles.dropdown}
              onPress={() => setShowItemDropdown(!showItemDropdown)}
            >
              <Text style={[styles.dropdownText, !selectedItem && styles.placeholderText]}>
                {getSelectedItemName()}
              </Text>
              <Ionicons 
                name={showItemDropdown ? "chevron-up" : "chevron-down"} 
                size={20} 
                color="#666" 
              />
            </TouchableOpacity>
            
            {/* Dropdown List */}
            {showItemDropdown && (
              <ScrollView 
                style={styles.dropdownList} 
                nestedScrollEnabled={true}
                showsVerticalScrollIndicator={true}
                bounces={false}
              >
                {items.map((item, index) => (
                  <TouchableOpacity
                    key={item.id}
                    style={[
                      styles.dropdownItem,
                      selectedItem === item.id && styles.selectedDropdownItem,
                      index === items.length - 1 && { borderBottomWidth: 0 }
                    ]}
                    onPress={() => {
                      setSelectedItem(item.id);
                      setShowItemDropdown(false);
                    }}
                  >
                    <View style={styles.dropdownItemContent}>
                      <Text style={[
                        styles.dropdownItemText,
                        selectedItem === item.id && styles.selectedDropdownItemText
                      ]}>
                        {item.item_name}
                      </Text>
                      <Text style={styles.dropdownItemSubtext}>
                        Category: {item.category}
                      </Text>
                    </View>
                    {selectedItem === item.id && (
                      <Ionicons name="checkmark-circle" size={20} color="#007AFF" />
                    )}
                  </TouchableOpacity>
                ))}
                
                {items.length === 0 && (
                  <View style={styles.emptyDropdown}>
                    <Text style={styles.emptyDropdownText}>No items available</Text>
                  </View>
                )}
              </ScrollView>
            )}
          </View>

          {/* Quantity Input */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Quantity</Text>
            <TextInput
              style={styles.input}
              value={quantity}
              onChangeText={setQuantity}
              placeholder="Enter quantity"
              keyboardType="numeric"
            />
          </View>

          {/* Save Button */}
          <TouchableOpacity 
            style={[
              styles.saveButton,
              (!selectedItem || !quantity) && styles.saveButtonDisabled
            ]}
            onPress={handleSaveStock}
            disabled={!selectedItem || !quantity || submitLoading}
          >
            {submitLoading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.saveButtonText}>Add Stock</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Stock Records List */}
        <View style={styles.recordsSection}>
          <Text style={styles.sectionTitle}>Stock Records ({stockRecords.length})</Text>
          
          {stockRecords.map((record) => (
            <View key={record.id} style={styles.recordCard}>
              <View style={styles.recordHeader}>
                <View style={styles.recordIcon}>
                  <Ionicons name="cube" size={24} color="#007AFF" />
                </View>
                <View style={styles.recordInfo}>
                  <Text style={styles.recordItemName}>{record.item_name}</Text>
                  <Text style={styles.recordCategory}>{record.category}</Text>
                </View>
                <View style={styles.recordQuantity}>
                  <Text style={styles.quantityNumber}>{record.quantity}</Text>
                  <Text style={styles.quantityLabel}>qty</Text>
                </View>
              </View>
              
              <View style={styles.recordFooter}>
                <Text style={styles.recordDate}>Added: {formatDate(record.created_at)}</Text>
              </View>
            </View>
          ))}

          {stockRecords.length === 0 && (
            <View style={styles.emptyContainer}>
              <Ionicons name="cube-outline" size={80} color="#ccc" />
              <Text style={styles.emptyText}>No stock records found</Text>
              <Text style={styles.emptySubtext}>Add your first stock entry to get started</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  refreshBtn: {
    padding: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: "#666",
  },
  content: {
    flex: 1,
    padding: 16,
  },
  // Form Styles
  formCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 20,
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
  },
  dropdown: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 15,
    backgroundColor: "#fff",
  },
  dropdownText: {
    fontSize: 16,
    color: "#333",
    flex: 1,
  },
  placeholderText: {
    color: "#999",
  },
  dropdownList: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    backgroundColor: "#fff",
    marginTop: 5,
    maxHeight: 200,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  dropdownItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dropdownItemContent: {
    flex: 1,
  },
  dropdownItemText: {
    fontSize: 16,
    color: "#333",
    fontWeight: "500",
  },
  dropdownItemSubtext: {
    fontSize: 14,
    color: "#666",
    marginTop: 2,
  },
  selectedDropdownItem: {
    backgroundColor: "#f0f8ff",
    borderLeftWidth: 3,
    borderLeftColor: "#007AFF",
  },
  selectedDropdownItemText: {
    color: "#007AFF",
    fontWeight: "600",
  },
  emptyDropdown: {
    padding: 20,
    alignItems: "center",
  },
  emptyDropdownText: {
    fontSize: 14,
    color: "#999",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 15,
    fontSize: 16,
    backgroundColor: "#fff",
  },
  saveButton: {
    backgroundColor: "#007AFF",
    borderRadius: 8,
    padding: 15,
    alignItems: "center",
    marginTop: 10,
  },
  saveButtonDisabled: {
    backgroundColor: "#ccc",
  },
  saveButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  // Records Section Styles
  recordsSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 16,
  },
  recordCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  recordHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  recordIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#f0f8ff",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  recordInfo: {
    flex: 1,
  },
  recordItemName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  recordCategory: {
    fontSize: 14,
    color: "#666",
  },
  recordQuantity: {
    alignItems: "center",
    backgroundColor: "#e8f5e8",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  quantityNumber: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#28a745",
  },
  quantityLabel: {
    fontSize: 12,
    color: "#28a745",
    marginTop: 2,
  },
  recordFooter: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  recordDate: {
    fontSize: 12,
    color: "#999",
  },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: 60,
    margin: 16,
    backgroundColor: "#fff",
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#666",
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#999",
    marginTop: 8,
    textAlign: "center",
  },
});