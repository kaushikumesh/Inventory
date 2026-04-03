import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { API_ENDPOINTS } from "../config/api";

interface InventoryItem {
  item_id: number;
  item_name: string;
  quantity: number;
  issued: number;
  returned: number;
  available: number;
  total_quantity: number;
}

export default function InventoryStock() {
  const router = useRouter();
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState("");
  const [filteredInventory, setFilteredInventory] = useState<InventoryItem[]>([]);

  useEffect(() => {
    fetchInventoryStock();
  }, []);

  useEffect(() => {
    filterInventory();
  }, [searchText, inventory]);

  const fetchInventoryStock = async () => {
    try {
      setLoading(true);
      const response = await fetch(API_ENDPOINTS.GET_INVENTORY_SUMMARY);
      const data = await response.json();

      if (data.success && data.data) {
        setInventory(data.data);
      }
    } catch (error) {
      console.error("Error fetching inventory:", error);
    } finally {
      setLoading(false);
    }
  };

  const filterInventory = () => {
    if (!searchText.trim()) {
      setFilteredInventory(inventory);
    } else {
      const filtered = inventory.filter((item) =>
        item.item_name.toLowerCase().includes(searchText.toLowerCase())
      );
      setFilteredInventory(filtered);
    }
  };

  const getAvailableColor = (available: number) => {
    if (available < 0) return "#dc3545"; // Red - negative stock
    if (available === 0) return "#ffc107"; // Yellow - no stock
    if (available < 10) return "#ff9800"; // Orange - low stock
    return "#28a745"; // Green - good stock
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      <LinearGradient colors={["#667eea", "#764ba2"]} style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={28} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Inventory Stock</Text>
          <TouchableOpacity onPress={fetchInventoryStock}>
            <Ionicons name="refresh" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#999" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search items..."
          value={searchText}
          onChangeText={setSearchText}
          placeholderTextColor="#999"
        />
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#667eea" />
        </View>
      ) : (
        <ScrollView style={styles.content}>
          {filteredInventory.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="cube-outline" size={64} color="#ccc" />
              <Text style={styles.emptyText}>No items found</Text>
            </View>
          ) : (
            filteredInventory.map((item) => (
              <View key={item.item_id} style={styles.itemCard}>
                <View style={styles.itemHeader}>
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemName}>{item.item_name}</Text>
                    <Text style={styles.itemId}>ID: {item.item_id}</Text>
                  </View>
                  <View
                    style={[
                      styles.availableBadge,
                      { backgroundColor: getAvailableColor(item.available) },
                    ]}
                  >
                    <Text style={styles.availableText}>{item.available}</Text>
                  </View>
                </View>

                <View style={styles.statsContainer}>
                  <View style={styles.statBox}>
                    <View style={styles.statIconContainer}>
                      <Ionicons name="cube" size={24} color="#667eea" />
                    </View>
                    <Text style={styles.statLabel}>Quantity</Text>
                    <Text style={styles.statValue}>{item.quantity}</Text>
                    <Text style={styles.totalQuantityText}>Total: {item.total_quantity}</Text>
                  </View>

                  <View style={styles.statBox}>
                    <View style={styles.statIconContainer}>
                      <Ionicons name="arrow-forward" size={24} color="#f093fb" />
                    </View>
                    <Text style={styles.statLabel}>Issued</Text>
                    <Text style={styles.statValue}>{item.issued}</Text>
                  </View>

                  <View style={styles.statBox}>
                    <View style={styles.statIconContainer}>
                      <Ionicons name="arrow-undo" size={24} color="#17a2b8" />
                    </View>
                    <Text style={styles.statLabel}>Produced</Text>
                    <Text style={styles.statValue}>{item.returned}</Text>
                  </View>

                  <View style={styles.statBox}>
                    <View style={styles.statIconContainer}>
                      <Ionicons name="checkmark-circle" size={24} color="#28a745" />
                    </View>
                    <Text style={styles.statLabel}>Available</Text>
                    <Text style={styles.statValue}>{item.available}</Text>
                  </View>
                </View>

                <View style={styles.formulaContainer}>
                  <Text style={styles.formulaText}>
                    Formula: Quantity ({item.quantity}) + Produced ({item.returned}) - Issued ({item.issued}) = Available ({item.available})
                  </Text>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  header: {
    paddingTop: 20,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#fff",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginVertical: 12,
    borderRadius: 8,
    paddingHorizontal: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 16,
    color: "#333",
  },
  content: {
    flex: 1,
    padding: 16,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: "#999",
    marginTop: 12,
  },
  itemCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  itemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  itemId: {
    fontSize: 12,
    color: "#999",
    marginTop: 4,
  },
  availableBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 60,
    alignItems: "center",
  },
  availableText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
    gap: 8,
  },
  statBox: {
    flex: 1,
    backgroundColor: "#f9f9f9",
    borderRadius: 8,
    padding: 12,
    alignItems: "center",
  },
  statIconContainer: {
    marginBottom: 8,
  },
  statLabel: {
    fontSize: 11,
    color: "#999",
    marginBottom: 4,
    fontWeight: "500",
  },
  statValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  totalQuantityText: {
    fontSize: 10,
    color: "#999",
    marginTop: 4,
    fontWeight: "500",
  },
  formulaContainer: {
    backgroundColor: "#f0f0f0",
    borderRadius: 8,
    padding: 12,
    borderLeftWidth: 4,
    borderLeftColor: "#667eea",
  },
  formulaText: {
    fontSize: 11,
    color: "#666",
    fontWeight: "500",
    lineHeight: 16,
  },
});
