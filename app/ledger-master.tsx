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
    TouchableOpacity,
    View
} from "react-native";
import { API_ENDPOINTS } from "../config/api";

interface LedgerEntry {
  id: number;
  item_id: number;
  qty: number;
  remaining_qty: number;
  date: string;
  item_name?: string;
}

export default function LedgerMaster() {
  const router = useRouter();
  const [ledgerData, setLedgerData] = useState<LedgerEntry[]>([]);
  const [filteredData, setFilteredData] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  
  // Filter states
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null);
  const [showItemSearchDropdown, setShowItemSearchDropdown] = useState(false);
  const [items, setItems] = useState<Array<{ id: number; item_name: string }>>([]);
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");
  
  // Date picker states (for mobile)
  const [showFromDatePicker, setShowFromDatePicker] = useState(false);
  const [showToDatePicker, setShowToDatePicker] = useState(false);

  useEffect(() => {
    fetchItems();
    generateLedgerOnLoad();
  }, []);

  // Apply filters whenever data or filters change
  useEffect(() => {
    applyFilters();
  }, [ledgerData, selectedItemId, dateFrom, dateTo]);

  const fetchItems = async () => {
    try {
      const response = await fetch(API_ENDPOINTS.GET_ITEMS);
      const data = await response.json();
      
      if (data.success && data.items) {
        setItems(data.items);
      }
    } catch (error) {
      console.error("Error fetching items:", error);
    }
  };

  const generateLedgerOnLoad = async () => {
    setGenerating(true);
    try {
      console.log("=== GENERATING LEDGER ON LOAD ===");
      
      // First fetch items
      const itemsResponse = await fetch(API_ENDPOINTS.GET_ITEMS);
      const itemsData = await itemsResponse.json();
      console.log("Items fetched:", itemsData);
      
      if (itemsData.success && itemsData.items) {
        console.log("Setting items:", itemsData.items.length);
        setItems(itemsData.items);
      }
      
      // Then generate ledger
      console.log("Calling generate ledger API...");
      const response = await fetch(API_ENDPOINTS.GENERATE_ITEM_LEDGER, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      const data = await response.json();
      console.log("Generate ledger response:", data);
      
      if (data.success) {
        console.log("✅ Ledger generated on load");
        // Wait a bit for ledger to be saved
        await new Promise(resolve => setTimeout(resolve, 500));
        fetchLedgerData();
      } else {
        console.log("⚠️ Ledger generation returned success=false, fetching anyway");
        fetchLedgerData();
      }
    } catch (error) {
      console.error("❌ Error generating ledger on load:", error);
      fetchLedgerData();
    } finally {
      setGenerating(false);
    }
  };

  const fetchLedgerData = async () => {
    setLoading(true);
    try {
      console.log("=== FETCHING LEDGER DATA ===");
      console.log("API URL:", API_ENDPOINTS.GET_ITEM_LEDGER);
      
      const response = await fetch(API_ENDPOINTS.GET_ITEM_LEDGER);
      console.log("Response status:", response.status);
      console.log("Response ok:", response.ok);
      
      const data = await response.json();
      console.log("Ledger response data:", data);
      console.log("Is Array?:", Array.isArray(data));
      console.log("Data length:", data?.length);
      
      if (Array.isArray(data)) {
        // First fetch fresh items to ensure we have latest data
        const itemsResponse = await fetch(API_ENDPOINTS.GET_ITEMS);
        const itemsData = await itemsResponse.json();
        const freshItems = itemsData.success && itemsData.items ? itemsData.items : items;
        
        console.log("Fresh items count:", freshItems.length);
        
        // Enrich data with item names
        const enrichedData = data.map((entry: LedgerEntry) => {
          const item = freshItems.find((i: any) => i.id === entry.item_id);
          console.log(`Item ID: ${entry.item_id}, Found Item:`, item);
          return {
            ...entry,
            item_name: item?.item_name || `Item ${entry.item_id}`
          };
        });
        
        console.log("✅ Enriched ledger data:", enrichedData.length, "entries");
        setLedgerData(enrichedData);
      } else {
        console.log("❌ Data is not an array");
      }
    } catch (error) {
      console.error("❌ Error fetching ledger data:", error);
      Alert.alert("Error", "Failed to load ledger data");
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...ledgerData];

    // Filter by item_id
    if (selectedItemId) {
      filtered = filtered.filter(entry => entry.item_id === selectedItemId);
    }

    // Date range filter
    if (dateFrom) {
      const fromDate = new Date(dateFrom);
      fromDate.setHours(0, 0, 0, 0);
      filtered = filtered.filter(entry => {
        const entryDate = new Date(entry.date);
        entryDate.setHours(0, 0, 0, 0);
        return entryDate >= fromDate;
      });
    }

    if (dateTo) {
      const toDate = new Date(dateTo);
      toDate.setHours(23, 59, 59, 999);
      filtered = filtered.filter(entry => {
        const entryDate = new Date(entry.date);
        return entryDate <= toDate;
      });
    }

    setFilteredData(filtered);
  };

  // Handle date change for mobile DateTimePicker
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

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-GB', {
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

  const formatNumber = (num: number) => {
    return num.toString().padStart(5, ' ');
  };

  // Get unique dates from ledger data
  const getUniqueDates = () => {
    const dates = new Set(ledgerData.map(entry => 
      new Date(entry.date).toLocaleDateString('en-GB')
    ));
    return Array.from(dates).sort();
  };

  if (loading && ledgerData.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Ledger Master</Text>
          <View style={{ width: 24 }} />
        </View>
        
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading ledger data...</Text>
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
        <Text style={styles.headerTitle}>Ledger Master</Text>
        <TouchableOpacity onPress={fetchLedgerData} style={styles.refreshBtn}>
          <Ionicons name="refresh" size={20} color="#333" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {/* Filters Section */}
        <View style={styles.filterCard}>
          <Text style={styles.filterTitle}>Filters</Text>
          
          {/* Search Item Name Dropdown */}
          <View style={styles.filterGroup}>
            <Text style={styles.filterLabel}>Search Item Name</Text>
            <TouchableOpacity 
              style={styles.dropdown}
              onPress={() => setShowItemSearchDropdown(!showItemSearchDropdown)}
            >
              <Text style={[styles.dropdownText, !selectedItemId && styles.placeholderText]}>
                {selectedItemId ? items.find(i => i.id === selectedItemId)?.item_name : "Select Item"}
              </Text>
              <Ionicons 
                name={showItemSearchDropdown ? "chevron-up" : "chevron-down"} 
                size={20} 
                color="#666" 
              />
            </TouchableOpacity>
            
            {showItemSearchDropdown && (
              <ScrollView 
                style={styles.dropdownList}
                nestedScrollEnabled={true}
              >
                <TouchableOpacity
                  style={[
                    styles.dropdownItem,
                    !selectedItemId && styles.selectedDropdownItem
                  ]}
                  onPress={() => {
                    setSelectedItemId(null);
                    setShowItemSearchDropdown(false);
                  }}
                >
                  <Text style={[
                    styles.dropdownItemText,
                    !selectedItemId && styles.selectedDropdownItemText
                  ]}>
                    All Items
                  </Text>
                  {!selectedItemId && (
                    <Ionicons name="checkmark-circle" size={18} color="#007AFF" />
                  )}
                </TouchableOpacity>

                {items.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    style={[
                      styles.dropdownItem,
                      selectedItemId === item.id && styles.selectedDropdownItem
                    ]}
                    onPress={() => {
                      setSelectedItemId(item.id);
                      setShowItemSearchDropdown(false);
                    }}
                  >
                    <Text style={[
                      styles.dropdownItemText,
                      selectedItemId === item.id && styles.selectedDropdownItemText
                    ]}>
                      {item.item_name}
                    </Text>
                    {selectedItemId === item.id && (
                      <Ionicons name="checkmark-circle" size={18} color="#007AFF" />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>

          {/* Date Range Filter */}
          <View style={styles.dateRangeContainer}>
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
                  <Text style={[styles.dateInput, !dateFrom && styles.datePlaceholder]}>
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
                  <Text style={[styles.dateInput, !dateTo && styles.datePlaceholder]}>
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

          {/* Clear Filters Button */}
          {(selectedItemId || dateFrom || dateTo) && (
            <TouchableOpacity 
              style={styles.clearButton}
              onPress={() => {
                setSelectedItemId(null);
                setDateFrom("");
                setDateTo("");
              }}
            >
              <Ionicons name="close-circle" size={18} color="#fff" />
              <Text style={styles.clearButtonText}>Clear Filters</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Ledger Table */}
        <View style={styles.tableCard}>
          <Text style={styles.tableTitle}>Ledger Entries ({filteredData.length})</Text>
          
          {filteredData.length > 0 ? (
            <View style={styles.table}>
              <View style={styles.tableContainer}>
                {/* Table Header */}
                <View style={[styles.tableRow, styles.tableHeader]}>
                  <Text style={[styles.tableCell, styles.headerCell, { flex: 0.6 }]}>ID</Text>
                  <Text style={[styles.tableCell, styles.headerCell, { flex: 1.5 }]}>Item Name</Text>
                  <Text style={[styles.tableCell, styles.headerCell, { flex: 0.8 }]}>Qty</Text>
                  <Text style={[styles.tableCell, styles.headerCell, { flex: 1 }]}>Remaining</Text>
                  <Text style={[styles.tableCell, styles.headerCell, { flex: 1.4 }]}>Date</Text>
                </View>

                {/* Table Rows */}
                <ScrollView style={{ flex: 1 }}>
                  {filteredData.map((entry, index) => (
                    <View 
                      key={entry.id} 
                      style={[
                        styles.tableRow,
                        index % 2 === 0 ? styles.tableRowEven : styles.tableRowOdd
                      ]}
                    >
                      <Text style={[styles.tableCell, { flex: 0.6 }]}>{entry.id}</Text>
                      <Text style={[styles.tableCell, { flex: 1.5 }]} numberOfLines={2}>{entry.item_name}</Text>
                      <Text style={[
                        styles.tableCell, 
                        { flex: 0.8 },
                        entry.qty < 0 ? styles.negativeValue : styles.positiveValue
                      ]}>
                        {formatNumber(entry.qty)}
                      </Text>
                      <Text style={[
                        styles.tableCell, 
                        { flex: 1 },
                        entry.remaining_qty < 0 ? styles.negativeValue : styles.positiveValue
                      ]}>
                        {formatNumber(entry.remaining_qty)}
                      </Text>
                      <Text style={[styles.tableCell, { flex: 1.4, fontSize: 11 }]} numberOfLines={2}>
                        {formatDate(entry.date)}
                      </Text>
                    </View>
                  ))}
                </ScrollView>
              </View>
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="document-outline" size={60} color="#ccc" />
              <Text style={styles.emptyText}>No ledger entries found</Text>
              <Text style={styles.emptySubtext}>
                {ledgerData.length === 0 
                  ? "Generate ledger to see entries" 
                  : "No entries match your filters"}
              </Text>
            </View>
          )}
        </View>

        {/* Summary Stats */}
        {filteredData.length > 0 && (
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Summary</Text>
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Total Entries</Text>
                <Text style={styles.summaryValue}>{filteredData.length}</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Total Qty</Text>
                <Text style={[
                  styles.summaryValue,
                  filteredData.reduce((sum, e) => sum + e.qty, 0) < 0 
                    ? styles.negativeValue 
                    : styles.positiveValue
                ]}>
                  {filteredData.reduce((sum, e) => sum + e.qty, 0)}
                </Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Final Balance</Text>
                <Text style={[
                  styles.summaryValue,
                  filteredData[filteredData.length - 1]?.remaining_qty < 0 
                    ? styles.negativeValue 
                    : styles.positiveValue
                ]}>
                  {filteredData[filteredData.length - 1]?.remaining_qty || 0}
                </Text>
              </View>
            </View>
          </View>
        )}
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
  filterCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  filterTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 12,
  },
  filterGroup: {
    marginBottom: 12,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#333",
    marginBottom: 6,
  },
  dateRangeContainer: {
    flexDirection: "row",
    gap: 10,
  },
  dateInputWrapper: {
    flex: 1,
  },
  dateRangeLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: "#666",
    marginBottom: 4,
  },
  dropdown: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 12,
    backgroundColor: "#fff",
  },
  dropdownText: {
    fontSize: 14,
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
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dropdownItemText: {
    fontSize: 14,
    color: "#333",
    fontWeight: "500",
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
  clearButton: {
    backgroundColor: "#dc3545",
    borderRadius: 8,
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 8,
  },
  clearButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  // Date Range Styles
  dateRangeContainer: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  dateColumn: {
    flex: 1,
  },
  dateInputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  dateIcon: {
    marginRight: 8,
  },
  dateInput: {
    flex: 1,
    fontSize: 13,
    color: "#333",
    paddingVertical: 0,
  },
  datePlaceholder: {
    color: "#999",
  },
  datePickerContainer: {
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#ddd",
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginTop: 8,
  },
  datePickerButton: {
    backgroundColor: "#007AFF",
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: "center",
  },
  datePickerButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  tableCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  tableTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 12,
  },
  table: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    overflow: "hidden",
  },
  tableContainer: {
    flex: 1,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  tableHeader: {
    backgroundColor: "#f8f9fa",
    borderBottomWidth: 2,
    borderBottomColor: "#ddd",
  },
  tableCell: {
    paddingVertical: 12,
    paddingHorizontal: 8,
    fontSize: 12,
    color: "#333",
  },
  headerCell: {
    fontWeight: "bold",
    color: "#333",
  },
  tableRowEven: {
    backgroundColor: "#fff",
  },
  tableRowOdd: {
    backgroundColor: "#f9f9f9",
  },
  positiveValue: {
    color: "#28a745",
    fontWeight: "600",
  },
  negativeValue: {
    color: "#dc3545",
    fontWeight: "600",
  },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#666",
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 13,
    color: "#999",
    marginTop: 6,
  },
  summaryCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    gap: 12,
  },
  summaryItem: {
    flex: 1,
    alignItems: "center",
    backgroundColor: "#f8f9fa",
    borderRadius: 8,
    padding: 12,
  },
  summaryLabel: {
    fontSize: 12,
    color: "#666",
    marginBottom: 6,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
});
