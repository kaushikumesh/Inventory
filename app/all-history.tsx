import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from '@react-native-community/datetimepicker';
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Platform,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from "react-native";
import { API_ENDPOINTS } from "../config/api";

interface HistoryRecord {
  id: number;
  assignment_no: number;
  item_name: string;
  user_name: string;
  location: string;
  entry_type: string;
  qty: number;
  entry_date: string;
}

export default function AllHistory() {
  const router = useRouter();
  const [historyData, setHistoryData] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEntryType, setSelectedEntryType] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState<Date | null>(null);
  const [dateTo, setDateTo] = useState<Date | null>(null);
  
  // Dropdown states
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState("");
  
  // Date picker states
  const [showFromDatePicker, setShowFromDatePicker] = useState(false);
  const [showToDatePicker, setShowToDatePicker] = useState(false);

  useEffect(() => {
    fetchAllHistory();
  }, []);

  const fetchAllHistory = async () => {
    setLoading(true);
    try {
      console.log("=== FETCHING ALL HISTORY ===");
      console.log("API URL:", API_ENDPOINTS.GET_PRODUCTION_REPORT);
      
      const response = await fetch(API_ENDPOINTS.GET_PRODUCTION_REPORT);
      console.log("Response status:", response.status);
      
      const data = await response.json();
      console.log("Response data:", data);
      
      if (Array.isArray(data)) {
        console.log("✅ Setting history:", data.length, "records");
        setHistoryData(data);
      } else {
        console.log("❌ Data is not an array");
        Alert.alert("Error", "Failed to load history");
      }
    } catch (error) {
      console.error("❌ Fetch history error:", error);
      Alert.alert("Error", "Network error while loading history");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateString;
    }
  };

  // Get unique users
  const getUniqueUsers = () => {
    const users = [...new Set(historyData.map(r => r.user_name))];
    return users.sort();
  };

  // Filter users based on search
  const getFilteredUsers = () => {
    const users = getUniqueUsers();
    if (!userSearchQuery.trim()) return users;
    return users.filter(user => 
      user.toLowerCase().includes(userSearchQuery.toLowerCase())
    );
  };

  // Format date for display
  const formatDateForDisplay = (date: Date | null) => {
    if (!date) return "";
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Handle date change
  const onFromDateChange = (event: any, selectedDate?: Date) => {
    setShowFromDatePicker(false);
    if (selectedDate) {
      setDateFrom(selectedDate);
    }
  };

  const onToDateChange = (event: any, selectedDate?: Date) => {
    setShowToDatePicker(false);
    if (selectedDate) {
      setDateTo(selectedDate);
    }
  };

  // Filter history based on all filters
  const getFilteredHistory = () => {
    let filtered = historyData;

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(record => 
        record.item_name.toLowerCase().includes(query) ||
        record.user_name.toLowerCase().includes(query) ||
        record.assignment_no.toString().includes(query) ||
        (record.location && record.location.toLowerCase().includes(query))
      );
    }

    // Entry type filter
    if (selectedEntryType) {
      filtered = filtered.filter(record => record.entry_type === selectedEntryType);
    }

    // User filter
    if (selectedUser) {
      filtered = filtered.filter(record => record.user_name === selectedUser);
    }

    // Date range filter
    if (dateFrom) {
      const fromDate = new Date(dateFrom);
      fromDate.setHours(0, 0, 0, 0);
      filtered = filtered.filter(record => {
        const recordDate = new Date(record.entry_date);
        recordDate.setHours(0, 0, 0, 0);
        return recordDate >= fromDate;
      });
    }

    if (dateTo) {
      const toDate = new Date(dateTo);
      toDate.setHours(23, 59, 59, 999);
      filtered = filtered.filter(record => {
        const recordDate = new Date(record.entry_date);
        return recordDate <= toDate;
      });
    }

    return filtered;
  };

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedEntryType(null);
    setSelectedUser(null);
    setDateFrom(null);
    setDateTo(null);
    setUserSearchQuery("");
  };

  const hasActiveFilters = () => {
    return searchQuery || selectedEntryType || selectedUser || dateFrom || dateTo;
  };

  if (loading && historyData.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>All History</Text>
          <View style={{ width: 24 }} />
        </View>
        
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading history...</Text>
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
        <Text style={styles.headerTitle}>All History</Text>
        <TouchableOpacity onPress={fetchAllHistory} style={styles.refreshBtn}>
          <Ionicons name="refresh" size={20} color="#333" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {/* Search and Filters Section */}
        {historyData.length > 0 && (
          <View style={styles.filtersSection}>
            {/* Search Bar */}
            <View style={styles.searchContainer}>
              <Ionicons name="search" size={18} color="#999" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search by item, user, issue ID..."
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholderTextColor="#999"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery("")}>
                  <Ionicons name="close-circle" size={18} color="#999" />
                </TouchableOpacity>
              )}
            </View>

            {/* Filters Row */}
            <View style={styles.filtersRow}>
              {/* Entry Type */}
              <View style={styles.filterColumn}>
                <Text style={styles.filterLabel}>Type</Text>
                <View style={styles.typeButtons}>
                  <TouchableOpacity
                    style={[
                      styles.typeBtn,
                      selectedEntryType === 'ISSUED' && styles.typeBtnActiveIssued
                    ]}
                    onPress={() => setSelectedEntryType(selectedEntryType === 'ISSUED' ? null : 'ISSUED')}
                  >
                    <Text style={[
                      styles.typeBtnText,
                      selectedEntryType === 'ISSUED' && styles.typeBtnTextActive
                    ]}>
                      Issue
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.typeBtn,
                      selectedEntryType === 'PRODUCED' && styles.typeBtnActiveProduced
                    ]}
                    onPress={() => setSelectedEntryType(selectedEntryType === 'PRODUCED' ? null : 'PRODUCED')}
                  >
                    <Text style={[
                      styles.typeBtnText,
                      selectedEntryType === 'PRODUCED' && styles.typeBtnTextActive
                    ]}>
                      Prod
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* User Filter */}
              <View style={styles.filterColumn}>
                <Text style={styles.filterLabel}>User</Text>
                <TouchableOpacity
                  style={styles.filterDropdownBtn}
                  onPress={() => {
                    setShowUserDropdown(!showUserDropdown);
                    setUserSearchQuery("");
                  }}
                >
                  <Text style={styles.filterDropdownText} numberOfLines={1}>
                    {selectedUser || 'All'}
                  </Text>
                  <Ionicons 
                    name={showUserDropdown ? "chevron-up" : "chevron-down"} 
                    size={16} 
                    color="#666" 
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* User Dropdown with Search */}
            {showUserDropdown && (
              <View style={styles.dropdownContainer}>
                <View style={styles.dropdownSearchContainer}>
                  <Ionicons name="search" size={16} color="#999" />
                  <TextInput
                    style={styles.dropdownSearchInput}
                    placeholder="Search users..."
                    value={userSearchQuery}
                    onChangeText={setUserSearchQuery}
                    placeholderTextColor="#999"
                  />
                </View>
                <ScrollView style={styles.dropdownList} nestedScrollEnabled>
                  <TouchableOpacity
                    style={[styles.dropdownItem, !selectedUser && styles.dropdownItemActive]}
                    onPress={() => {
                      setSelectedUser(null);
                      setShowUserDropdown(false);
                      setUserSearchQuery("");
                    }}
                  >
                    <Text style={[
                      styles.dropdownItemText,
                      !selectedUser && styles.dropdownItemTextActive
                    ]}>
                      All Users
                    </Text>
                    {!selectedUser && <Ionicons name="checkmark" size={18} color="#007AFF" />}
                  </TouchableOpacity>
                  {getFilteredUsers().map((user) => (
                    <TouchableOpacity
                      key={user}
                      style={[styles.dropdownItem, selectedUser === user && styles.dropdownItemActive]}
                      onPress={() => {
                        setSelectedUser(user);
                        setShowUserDropdown(false);
                        setUserSearchQuery("");
                      }}
                    >
                      <Text style={[
                        styles.dropdownItemText,
                        selectedUser === user && styles.dropdownItemTextActive
                      ]}>
                        {user}
                      </Text>
                      {selectedUser === user && <Ionicons name="checkmark" size={18} color="#007AFF" />}
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Date Range */}
            <View style={styles.dateRangeRow}>
              <View style={styles.dateColumn}>
                <Text style={styles.filterLabel}>From Date</Text>
                {Platform.OS === 'web' ? (
                  <View style={styles.datePickerBtn}>
                    <Ionicons name="calendar-outline" size={16} color="#666" />
                    <input
                      type="date"
                      value={dateFrom ? formatDateForDisplay(dateFrom) : ''}
                      onChange={(e: any) => {
                        const date = e.target.value ? new Date(e.target.value) : null;
                        setDateFrom(date);
                      }}
                      style={{
                        flex: 1,
                        fontSize: 13,
                        color: '#333',
                        border: 'none',
                        outline: 'none',
                        backgroundColor: 'transparent',
                        fontFamily: 'inherit',
                        marginLeft: 8,
                      }}
                    />
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.datePickerBtn}
                    onPress={() => setShowFromDatePicker(true)}
                  >
                    <Ionicons name="calendar-outline" size={16} color="#666" />
                    <Text style={styles.datePickerText}>
                      {dateFrom ? formatDateForDisplay(dateFrom) : 'Select Date'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.dateColumn}>
                <Text style={styles.filterLabel}>To Date</Text>
                {Platform.OS === 'web' ? (
                  <View style={styles.datePickerBtn}>
                    <Ionicons name="calendar-outline" size={16} color="#666" />
                    <input
                      type="date"
                      value={dateTo ? formatDateForDisplay(dateTo) : ''}
                      onChange={(e: any) => {
                        const date = e.target.value ? new Date(e.target.value) : null;
                        setDateTo(date);
                      }}
                      style={{
                        flex: 1,
                        fontSize: 13,
                        color: '#333',
                        border: 'none',
                        outline: 'none',
                        backgroundColor: 'transparent',
                        fontFamily: 'inherit',
                        marginLeft: 8,
                      }}
                    />
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.datePickerBtn}
                    onPress={() => setShowToDatePicker(true)}
                  >
                    <Ionicons name="calendar-outline" size={16} color="#666" />
                    <Text style={styles.datePickerText}>
                      {dateTo ? formatDateForDisplay(dateTo) : 'Select Date'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Date Pickers for Mobile */}
            {Platform.OS !== 'web' && showFromDatePicker && (
              <View style={styles.datePickerContainer}>
                <DateTimePicker
                  value={dateFrom || new Date()}
                  mode="date"
                  display="default"
                  onChange={onFromDateChange}
                />
              </View>
            )}

            {Platform.OS !== 'web' && showToDatePicker && (
              <View style={styles.datePickerContainer}>
                <DateTimePicker
                  value={dateTo || new Date()}
                  mode="date"
                  display="default"
                  onChange={onToDateChange}
                />
              </View>
            )}

            {/* Clear Filters Button */}
            {hasActiveFilters() && (
              <TouchableOpacity style={styles.clearAllBtn} onPress={clearFilters}>
                <Ionicons name="close-circle" size={18} color="#dc3545" />
                <Text style={styles.clearAllBtnText}>Clear All Filters</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* History Cards - Grouped by Assignment */}
        <View style={styles.historySection}>
          {getFilteredHistory().length > 0 ? (
            (() => {
              // Group by assignment_no
              const grouped = getFilteredHistory().reduce((acc, record) => {
                if (!acc[record.assignment_no]) {
                  acc[record.assignment_no] = {
                    assignment_no: record.assignment_no,
                    issued: [],
                    produced: []
                  };
                }
                if (record.entry_type === 'ISSUED') {
                  acc[record.assignment_no].issued.push(record);
                } else {
                  acc[record.assignment_no].produced.push(record);
                }
                return acc;
              }, {} as Record<number, { assignment_no: number; issued: HistoryRecord[]; produced: HistoryRecord[] }>);

              return Object.values(grouped).map((group, index) => (
                <View key={group.assignment_no} style={styles.historyCard}>
                  {/* Header */}
                  <View style={styles.historyHeader}>
                    <Text style={styles.historyTitle}>Issue #{group.assignment_no}</Text>
                    <Text style={styles.historySubtitle}>
                      Issued: {group.issued.length} | Produced: {group.produced.length}
                    </Text>
                  </View>

                  {/* Two Column Layout */}
                  <View style={styles.twoColumnContainer}>
                    {/* Left Column - Issued Items */}
                    <View style={styles.columnContainer}>
                      <View style={styles.columnHeader}>
                        <Ionicons name="checkmark-circle" size={18} color="#4CAF50" />
                        <Text style={styles.columnHeaderText}>Issued</Text>
                      </View>
                      {group.issued.length > 0 && (
                        <Text style={styles.dateLabel}>{formatDate(group.issued[0].entry_date)}</Text>
                      )}
                      
                      {group.issued.length > 0 ? (
                        <View style={styles.itemsList}>
                          {group.issued.map((item, idx) => (
                            <View key={`issued-${idx}`} style={styles.simpleItem}>
                              <Text style={styles.simpleItemText}>• {item.item_name}</Text>
                              <Text style={styles.simpleItemQty}>Qty: {item.qty}</Text>
                              <Text style={styles.simpleItemUser}>User: {item.user_name}</Text>
                              {item.location && (
                                <Text style={styles.simpleItemLocation}>📍 {item.location}</Text>
                              )}
                            </View>
                          ))}
                        </View>
                      ) : (
                        <View style={styles.emptyColumn}>
                          <Text style={styles.emptyColumnText}>No items issued</Text>
                        </View>
                      )}
                    </View>

                    {/* Right Column - Produced Items */}
                    <View style={styles.columnContainer}>
                      <View style={styles.columnHeader}>
                        <Ionicons name="return-down-back" size={18} color="#FF9800" />
                        <Text style={styles.columnHeaderText}>Produced</Text>
                      </View>
                      {group.produced.length > 0 && (
                        <Text style={styles.dateLabel}>{formatDate(group.produced[0].entry_date)}</Text>
                      )}
                      
                      {group.produced.length > 0 ? (
                        <View style={styles.itemsList}>
                          {group.produced.map((item, idx) => (
                            <View key={`produced-${idx}`} style={styles.simpleItem}>
                              <Text style={styles.simpleItemText}>• {item.item_name}</Text>
                              <Text style={styles.simpleItemQty}>Qty: {item.qty}</Text>
                              <Text style={styles.simpleItemUser}>User: {item.user_name}</Text>
                              {item.location && (
                                <Text style={styles.simpleItemLocation}>📍 {item.location}</Text>
                              )}
                            </View>
                          ))}
                        </View>
                      ) : (
                        <View style={styles.emptyColumn}>
                          <Text style={styles.emptyColumnText}>No items produced</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              ));
            })()
          ) : historyData.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="document-outline" size={80} color="#ccc" />
              <Text style={styles.emptyText}>No history found</Text>
              <Text style={styles.emptySubtext}>History will appear here when items are issued or produced</Text>
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="search-outline" size={60} color="#ccc" />
              <Text style={styles.emptyText}>No matching records</Text>
              <Text style={styles.emptySubtext}>Try adjusting your filters</Text>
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
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: "#666",
  },
  content: {
    flex: 1,
    padding: 12,
  },
  // Filters Section
  filtersSection: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f8f9fa",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#333",
    paddingVertical: 0,
  },
  filtersRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  filterColumn: {
    flex: 1,
  },
  filterLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#495057",
    marginBottom: 6,
  },
  typeButtons: {
    flexDirection: "row",
    gap: 4,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 6,
    backgroundColor: "#f0f0f0",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  typeBtnActiveIssued: {
    backgroundColor: "#dc3545",
    borderColor: "#dc3545",
  },
  typeBtnActiveProduced: {
    backgroundColor: "#28a745",
    borderColor: "#28a745",
  },
  typeBtnText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#666",
  },
  typeBtnTextActive: {
    color: "#fff",
  },
  filterDropdownBtn: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#f8f9fa",
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#dee2e6",
  },
  filterDropdownText: {
    fontSize: 12,
    color: "#333",
    flex: 1,
  },
  dropdownContainer: {
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#dee2e6",
    marginBottom: 12,
    maxHeight: 250,
  },
  dropdownSearchContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
    gap: 8,
  },
  dropdownSearchInput: {
    flex: 1,
    fontSize: 13,
    color: "#333",
    paddingVertical: 0,
  },
  dropdownList: {
    maxHeight: 180,
  },
  dropdownItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f8f9fa",
  },
  dropdownItemActive: {
    backgroundColor: "#f0f8ff",
  },
  dropdownItemText: {
    fontSize: 13,
    color: "#333",
  },
  dropdownItemTextActive: {
    color: "#007AFF",
    fontWeight: "600",
  },
  dateRangeRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  dateColumn: {
    flex: 1,
  },
  datePickerBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f8f9fa",
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#dee2e6",
    gap: 8,
  },
  datePickerText: {
    fontSize: 12,
    color: "#333",
    flex: 1,
  },
  clearAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff5f5",
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#dc3545",
    gap: 6,
  },
  clearAllBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#dc3545",
  },
  datePickerContainer: {
    marginBottom: 12,
  },
  // History Cards
  historySection: {
    flex: 1,
  },
  historyCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#2196F3',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  historyHeader: {
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  historyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  historySubtitle: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  twoColumnContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  columnContainer: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 10,
  },
  columnHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  columnHeaderText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#333',
    marginLeft: 6,
  },
  dateLabel: {
    fontSize: 10,
    color: '#999',
    marginBottom: 8,
    fontStyle: 'italic',
  },
  itemsList: {
    flex: 1,
  },
  simpleItem: {
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  simpleItemText: {
    fontSize: 12,
    color: '#333',
    marginBottom: 3,
    fontWeight: '600',
  },
  simpleItemQty: {
    fontSize: 11,
    color: '#007AFF',
    marginLeft: 12,
    marginBottom: 2,
    fontWeight: '600',
  },
  simpleItemUser: {
    fontSize: 10,
    color: '#666',
    marginLeft: 12,
    marginBottom: 2,
  },
  simpleItemLocation: {
    fontSize: 10,
    color: '#28a745',
    marginLeft: 12,
  },
  emptyColumn: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 30,
  },
  emptyColumnText: {
    fontSize: 11,
    color: '#999',
    fontStyle: 'italic',
  },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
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
