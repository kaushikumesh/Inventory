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

interface ReturnRecord {
  id: number;
  item_id: number;
  item_name: string;
  user_id: number;
  user_name: string;
  location_id: number;
  location_name: string;
  quantity: number;
  assigned_at: string;
  returned_at: string;
  days_held: number;
}

export default function ReturnHistory() {
  const router = useRouter();
  const [returns, setReturns] = useState<ReturnRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState("");
  const [filteredReturns, setFilteredReturns] = useState<ReturnRecord[]>([]);
  const [sortBy, setSortBy] = useState<string>("RECENT");

  useEffect(() => {
    fetchReturnHistory();
  }, []);

  useEffect(() => {
    filterAndSortReturns();
  }, [searchText, sortBy, returns]);

  const fetchReturnHistory = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_ENDPOINTS.GET_ASSIGNMENTS}?include_all=true`);
      const data = await response.json();

      if (data.success && data.assignments) {
        // Filter only returned items
        const returnedItems = data.assignments
          .filter((a: any) => a.status?.toLowerCase() === "returned" && a.returned_at)
          .map((a: any) => {
            const assignedDate = new Date(a.assigned_at);
            const returnedDate = new Date(a.returned_at);
            const daysHeld = Math.floor(
              (returnedDate.getTime() - assignedDate.getTime()) / (1000 * 60 * 60 * 24)
            );

            return {
              id: a.id,
              item_id: a.item_id,
              item_name: a.item_name,
              user_id: a.user_id,
              user_name: a.user_name,
              location_id: a.location_id,
              location_name: a.location_name,
              quantity: a.quantity || 1,
              assigned_at: a.assigned_at,
              returned_at: a.returned_at,
              days_held: daysHeld,
            };
          });

        setReturns(returnedItems);
      }
    } catch (error) {
      console.error("Error fetching returns:", error);
    } finally {
      setLoading(false);
    }
  };

  const filterAndSortReturns = () => {
    let filtered = returns;

    // Filter by search text
    if (searchText.trim()) {
      filtered = filtered.filter(
        (r) =>
          r.item_name.toLowerCase().includes(searchText.toLowerCase()) ||
          r.user_name.toLowerCase().includes(searchText.toLowerCase()) ||
          r.location_name.toLowerCase().includes(searchText.toLowerCase())
      );
    }

    // Sort
    let sorted = [...filtered];
    switch (sortBy) {
      case "RECENT":
        sorted.sort(
          (a, b) =>
            new Date(b.returned_at).getTime() - new Date(a.returned_at).getTime()
        );
        break;
      case "OLDEST":
        sorted.sort(
          (a, b) =>
            new Date(a.returned_at).getTime() - new Date(b.returned_at).getTime()
        );
        break;
      case "LONGEST_HELD":
        sorted.sort((a, b) => b.days_held - a.days_held);
        break;
      case "SHORTEST_HELD":
        sorted.sort((a, b) => a.days_held - b.days_held);
        break;
    }

    setFilteredReturns(sorted);
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleString();
    } catch {
      return dateString;
    }
  };

  const getDaysHeldColor = (days: number) => {
    if (days > 30) return "#dc3545";
    if (days > 14) return "#ffc107";
    return "#28a745";
  };

  const sortOptions = ["RECENT", "OLDEST", "LONGEST_HELD", "SHORTEST_HELD"];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      <LinearGradient colors={["#667eea", "#764ba2"]} style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={28} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Production History</Text>
          <TouchableOpacity onPress={fetchReturnHistory}>
            <Ionicons name="refresh" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#999" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search items, users, locations..."
          value={searchText}
          onChangeText={setSearchText}
          placeholderTextColor="#999"
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterContainer}
      >
        {sortOptions.map((option) => (
          <TouchableOpacity
            key={option}
            style={[
              styles.filterButton,
              sortBy === option && styles.filterButtonActive,
            ]}
            onPress={() => setSortBy(option)}
          >
            <Text
              style={[
                styles.filterButtonText,
                sortBy === option && styles.filterButtonTextActive,
              ]}
            >
              {option.replace(/_/g, " ")}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#667eea" />
        </View>
      ) : (
        <ScrollView style={styles.content}>
          {filteredReturns.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="arrow-undo-outline" size={64} color="#ccc" />
              <Text style={styles.emptyText}>No production found</Text>
            </View>
          ) : (
            <>
              <View style={styles.statsRow}>
                <View style={styles.statCard}>
                  <Text style={styles.statLabel}>Total Production</Text>
                  <Text style={styles.statValue}>{filteredReturns.length}</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statLabel}>Avg Days Held</Text>
                  <Text style={styles.statValue}>
                    {Math.round(
                      filteredReturns.reduce((sum, r) => sum + r.days_held, 0) /
                        filteredReturns.length
                    )}
                  </Text>
                </View>
              </View>

              {filteredReturns.map((returnRecord) => (
                <View key={returnRecord.id} style={styles.returnCard}>
                  <View style={styles.returnHeader}>
                    <View style={styles.returnIcon}>
                      <Ionicons name="arrow-undo" size={24} color="#fff" />
                    </View>
                    <View style={styles.returnInfo}>
                      <Text style={styles.itemName}>{returnRecord.item_name}</Text>
                      <Text style={styles.userName}>Produced by: {returnRecord.user_name}</Text>
                    </View>
                    <View
                      style={[
                        styles.daysHeldBadge,
                        { backgroundColor: getDaysHeldColor(returnRecord.days_held) },
                      ]}
                    >
                      <Text style={styles.daysHeldText}>{returnRecord.days_held}d</Text>
                    </View>
                  </View>

                  <View style={styles.returnDetails}>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Location:</Text>
                      <Text style={styles.detailValue}>{returnRecord.location_name}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Quantity:</Text>
                      <Text style={styles.detailValue}>{returnRecord.quantity}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Issued:</Text>
                      <Text style={styles.detailValue}>
                        {formatDate(returnRecord.assigned_at)}
                      </Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Produced:</Text>
                      <Text style={styles.detailValue}>
                        {formatDate(returnRecord.returned_at)}
                      </Text>
                    </View>
                  </View>
                </View>
              ))}
            </>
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
  filterContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  filterButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#f0f0f0",
    marginRight: 8,
  },
  filterButtonActive: {
    backgroundColor: "#667eea",
  },
  filterButtonText: {
    fontSize: 11,
    color: "#666",
    fontWeight: "500",
  },
  filterButtonTextActive: {
    color: "#fff",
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
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statLabel: {
    fontSize: 12,
    color: "#999",
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
  },
  returnCard: {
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
  returnHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  returnIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#17a2b8",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  returnInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
  },
  userName: {
    fontSize: 12,
    color: "#999",
    marginTop: 4,
  },
  daysHeldBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  daysHeldText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 12,
  },
  returnDetails: {
    borderTopWidth: 1,
    borderTopColor: "#eee",
    paddingTop: 12,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 12,
    color: "#999",
    fontWeight: "500",
  },
  detailValue: {
    fontSize: 12,
    color: "#333",
    fontWeight: "500",
    flex: 1,
    textAlign: "right",
  },
});
