import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from '@react-native-community/datetimepicker';
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Animated,
    Platform,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";
import { API_ENDPOINTS } from "../config/api";

interface HistoryItem {
  success: boolean;
  assignments: Array<{
    assignment_id: number;
    assigned_date: string;
    returned_date: string;
    total_assigned: number;
    total_returned: number;
    remaining: number;
    assigned_items: Array<{
      assignment_id: number;
      item_id: number;
      item_name: string;
      qty: number;
      action: string;
      user_id: number;
      created_at: string;
    }>;
    returned_items: Array<{
      assignment_id: number;
      item_id: number;
      item_name: string;
      qty: number;
      action: string;
      user_id: number;
      created_at: string;
    }>;
  }>;
}

export default function History() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const currentUser = params.user || params.name || "user1";
  
  // Parse user_id with better handling - handle array case
  let currentUserId: number | null = null;
  if (params.user_id) {
    let userIdValue = params.user_id;
    // If it's an array, take the first element
    if (Array.isArray(userIdValue)) {
      userIdValue = userIdValue[0];
    }
    const parsed = parseInt(userIdValue as string);
    currentUserId = isNaN(parsed) ? null : parsed;
  }
  
  console.log("=== HISTORY PAGE LOADED ===");
  console.log("Current User:", currentUser);
  console.log("Current User ID (raw):", params.user_id);
  console.log("Current User ID (parsed):", currentUserId);
  console.log("All params:", params);
  
  const [historyItems, setHistoryItems] = useState<HistoryItem | null>(null);
  const [loading, setLoading] = useState(false);
  
  // Date filter states
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");
  const [showFromDatePicker, setShowFromDatePicker] = useState(false);
  const [showToDatePicker, setShowToDatePicker] = useState(false);

  // Sidebar states
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    fetchHistory();
  }, []);

  // Helper function to format dates safely
  const formatDate = (dateString: string | null | undefined): string => {
    if (!dateString || dateString === 'null' || dateString === 'undefined') {
      return 'N/A';
    }
    
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return 'N/A';
      }
      
      // Format as: DD/MM/YYYY, HH:MM AM/PM
      return date.toLocaleString('en-GB', {
        day: '2-digit',
        month: '2-digit', 
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch (error) {
      console.error('Date formatting error:', error, 'for date:', dateString);
      return 'N/A';
    }
  };

  const fetchHistory = async () => {
    setLoading(true);
    try {
      console.log("=== FETCH HISTORY DEBUG ===");
      console.log("User ID:", currentUserId);
      
      // Fetch full history with all assignments
      const response = await fetch(`${API_ENDPOINTS.FULL_HISTORY}?user_id=${currentUserId}`);
      const data = await response.json();
      
      console.log("History response:", data);
      
      if (data.success) {
        // Store the full history data
        setHistoryItems(data as HistoryItem);
      } else {
        console.error("Fetch history failed:", data.message);
        Alert.alert("Error", data.message || "Could not load history");
      }
    } catch (error) {
      console.error("Fetch history error:", error);
      Alert.alert("Error", "Network error while loading history");
    } finally {
      setLoading(false);
    }
  };

  // Date filter handlers
  const onFromDateChange = (event: any, selectedDate?: Date) => {
    setShowFromDatePicker(false);
    if (selectedDate) {
      const year = selectedDate.getFullYear();
      const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
      const day = String(selectedDate.getDate()).padStart(2, '0');
      setDateFrom(`${year}-${month}-${day}`);
    }
  };

  const onToDateChange = (event: any, selectedDate?: Date) => {
    setShowToDatePicker(false);
    if (selectedDate) {
      const year = selectedDate.getFullYear();
      const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
      const day = String(selectedDate.getDate()).padStart(2, '0');
      setDateTo(`${year}-${month}-${day}`);
    }
  };

  // Filter assignments by date range
  const getFilteredAssignments = () => {
    if (!historyItems || !historyItems.assignments) return [];
    
    let filtered = historyItems.assignments;

    if (dateFrom) {
      const fromDate = new Date(dateFrom);
      fromDate.setHours(0, 0, 0, 0);
      filtered = filtered.filter(assignment => {
        const assignedDate = new Date(assignment.assigned_date);
        assignedDate.setHours(0, 0, 0, 0);
        return assignedDate >= fromDate;
      });
    }

    if (dateTo) {
      const toDate = new Date(dateTo);
      toDate.setHours(23, 59, 59, 999);
      filtered = filtered.filter(assignment => {
        const assignedDate = new Date(assignment.assigned_date);
        return assignedDate <= toDate;
      });
    }

    return filtered;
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

  const handleLogout = () => {
    router.replace("/");
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>History</Text>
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
            router.push({
              pathname: "/assign",
              params: { user: currentUser, name: currentUser }
            });
          }}
        >
          <Ionicons name="construct-outline" size={24} color="#fff" />
          <Text style={styles.sidebarItemText}>Issue</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.sidebarItem, styles.activeSidebarItem]}
          onPress={() => {
            toggleSidebar();
            // Already on history page
          }}
        >
          <Ionicons name="time-outline" size={24} color="#fff" />
          <Text style={styles.sidebarItemText}>History</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.sidebarItem}
          onPress={() => {
            toggleSidebar();
            handleLogout();
          }}
        >
          <Ionicons name="log-out-outline" size={24} color="#fff" />
          <Text style={styles.sidebarItemText}>Logout</Text>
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
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={toggleSidebar} style={styles.menuBtn}>
          <Ionicons name="menu" size={28} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>History</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={fetchHistory} style={styles.refreshBtn}>
            <Ionicons name="refresh" size={20} color="#333" />
          </TouchableOpacity>
        </View>
      </View>

      {/* History Content */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading history...</Text>
        </View>
      ) : !historyItems || !historyItems.assignments || historyItems.assignments.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="archive-outline" size={80} color="#ccc" />
          <Text style={styles.emptyText}>No history yet</Text>
          <Text style={styles.emptySubtext}>Your issues will appear here</Text>
        </View>
      ) : (
        <ScrollView style={styles.content}>
          {/* Date Filter Section */}
          <View style={styles.filterCard}>
            <Text style={styles.filterTitle}>Filter by Date</Text>
            <View style={styles.dateRangeRow}>
              <View style={styles.dateColumn}>
                <Text style={styles.filterLabel}>From Date</Text>
                {Platform.OS === 'web' ? (
                  <View style={styles.dateInputWrapper}>
                    <Ionicons name="calendar-outline" size={16} color="#666" style={styles.dateIcon} />
                    <input
                      type="date"
                      value={dateFrom}
                      onChange={(e: any) => setDateFrom(e.target.value)}
                      style={{
                        flex: 1,
                        fontSize: 13,
                        color: '#333',
                        border: 'none',
                        outline: 'none',
                        backgroundColor: 'transparent',
                        fontFamily: 'inherit',
                      }}
                    />
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.dateInputWrapper}
                    onPress={() => setShowFromDatePicker(true)}
                  >
                    <Ionicons name="calendar-outline" size={16} color="#666" style={styles.dateIcon} />
                    <Text style={[styles.dateText, !dateFrom && styles.datePlaceholder]}>
                      {dateFrom || 'Select Date'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.dateColumn}>
                <Text style={styles.filterLabel}>To Date</Text>
                {Platform.OS === 'web' ? (
                  <View style={styles.dateInputWrapper}>
                    <Ionicons name="calendar-outline" size={16} color="#666" style={styles.dateIcon} />
                    <input
                      type="date"
                      value={dateTo}
                      onChange={(e: any) => setDateTo(e.target.value)}
                      style={{
                        flex: 1,
                        fontSize: 13,
                        color: '#333',
                        border: 'none',
                        outline: 'none',
                        backgroundColor: 'transparent',
                        fontFamily: 'inherit',
                      }}
                    />
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.dateInputWrapper}
                    onPress={() => setShowToDatePicker(true)}
                  >
                    <Ionicons name="calendar-outline" size={16} color="#666" style={styles.dateIcon} />
                    <Text style={[styles.dateText, !dateTo && styles.datePlaceholder]}>
                      {dateTo || 'Select Date'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Date Pickers for Mobile */}
            {Platform.OS !== 'web' && showFromDatePicker && (
              <DateTimePicker
                value={dateFrom ? new Date(dateFrom) : new Date()}
                mode="date"
                display="default"
                onChange={onFromDateChange}
              />
            )}

            {Platform.OS !== 'web' && showToDatePicker && (
              <DateTimePicker
                value={dateTo ? new Date(dateTo) : new Date()}
                mode="date"
                display="default"
                onChange={onToDateChange}
              />
            )}

            {/* Clear Filter Button */}
            {(dateFrom || dateTo) && (
              <TouchableOpacity 
                style={styles.clearFilterBtn}
                onPress={() => {
                  setDateFrom("");
                  setDateTo("");
                }}
              >
                <Ionicons name="close-circle" size={16} color="#fff" />
                <Text style={styles.clearFilterText}>Clear Filter</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* History Cards */}
          {getFilteredAssignments().map((assignment, groupIndex) => (
            <View key={`assignment-${assignment.assignment_id}`} style={styles.historyCard}>
              {/* Header */}
              <View style={styles.historyHeader}>
                <Text style={styles.historyTitle}>Issue #{groupIndex + 1}</Text>
                <Text style={styles.historySubtitle}>
                  Issued: {assignment.total_assigned} | Produced: {assignment.total_returned}
                </Text>
              </View>

              {/* Two Column Layout */}
              <View style={styles.twoColumnContainer}>
                {/* Left Column - Assigned Items */}
                <View style={styles.columnContainer}>
                  <View style={styles.columnHeader}>
                    <Ionicons name="checkmark-circle" size={18} color="#4CAF50" />
                    <Text style={styles.columnHeaderText}>Issued</Text>
                  </View>
                  <Text style={styles.dateLabel}>{formatDate(assignment.assigned_date)}</Text>
                  
                  {assignment.assigned_items && assignment.assigned_items.length > 0 ? (
                    <View style={styles.itemsList}>
                      {assignment.assigned_items.map((item, index) => (
                        <View key={`assigned-${index}`} style={styles.simpleItem}>
                          <Text style={styles.simpleItemText}>• {item.item_name || `Item ${item.item_id}`}</Text>
                          <Text style={styles.simpleItemQty}>Qty: {item.qty}</Text>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <View style={styles.emptyColumn}>
                      <Text style={styles.emptyColumnText}>No items</Text>
                    </View>
                  )}
                </View>

                {/* Right Column - Returned Items */}
                <View style={styles.columnContainer}>
                  <View style={styles.columnHeader}>
                    <Ionicons name="return-down-back" size={18} color="#FF9800" />
                    <Text style={styles.columnHeaderText}>Produced</Text>
                  </View>
                  <Text style={styles.dateLabel}>{formatDate(assignment.returned_date)}</Text>
                  
                  {assignment.returned_items && assignment.returned_items.length > 0 ? (
                    <View style={styles.itemsList}>
                      {assignment.returned_items.map((item, index) => (
                        <View key={`returned-${index}`} style={styles.simpleItem}>
                          <Text style={styles.simpleItemText}>• {item.item_name || `Item ${item.item_id}`}</Text>
                          <Text style={styles.simpleItemQty}>Qty: {item.qty}</Text>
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
          ))}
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
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  menuBtn: {
    padding: 8,
    marginRight: 15,
  },
  headerCenter: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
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
  // Date Filter Styles
  filterCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  filterTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 12,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#666",
    marginBottom: 6,
  },
  dateRangeRow: {
    flexDirection: "row",
    gap: 10,
  },
  dateColumn: {
    flex: 1,
  },
  dateInputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f8f9fa",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  dateIcon: {
    marginRight: 8,
  },
  dateText: {
    flex: 1,
    fontSize: 13,
    color: "#333",
  },
  datePlaceholder: {
    color: "#999",
  },
  clearFilterBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#dc3545",
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: 12,
    gap: 6,
  },
  clearFilterText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },

  section: {
    marginBottom: 20,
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
  historyLocation: {
    fontSize: 13,
    color: '#666',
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
  historyItem: {
    backgroundColor: '#fff',
    padding: 8,
    marginBottom: 6,
    borderRadius: 6,
    borderLeftWidth: 3,
    borderLeftColor: '#2196F3',
  },
  itemNameText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
    flexWrap: 'wrap',
    flex: 1,
  },
  itemDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  itemQty: {
    fontSize: 10,
    fontWeight: '700',
    color: '#2196F3',
  },
  simpleItem: {
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  simpleItemText: {
    fontSize: 11,
    color: '#333',
    marginBottom: 2,
  },
  simpleItemQty: {
    fontSize: 10,
    color: '#666',
    marginLeft: 12,
  },
  itemTime: {
    fontSize: 9,
    color: '#999',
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
  itemRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  column: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 3,
  },
  columnLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#999',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  itemName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  quantity: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2196F3',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 100,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
  },
  // Sidebar Styles
  sidebar: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 250,
    backgroundColor: "#2c3e50",
    zIndex: 1000,
    paddingTop: 50,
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
  sidebarHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.1)",
  },
  sidebarTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
  },
  sidebarItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)",
  },
  activeSidebarItem: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderLeftWidth: 4,
    borderLeftColor: "#3498db",
  },
  sidebarItemText: {
    fontSize: 16,
    color: "#fff",
    marginLeft: 15,
  },

});