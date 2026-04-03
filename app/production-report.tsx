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

interface ProductionReport {
  id: number;
  assignment_no: number;
  item_name: string;
  user_name: string;
  location: string;
  opening_stock: number;
  entry_type: string;
  qty: number;
  remaining_qty: number;
  entry_date: string;
}

export default function ProductionReport() {
  const router = useRouter();
  const [reports, setReports] = useState<ProductionReport[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEntryType, setSelectedEntryType] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState<Date | null>(null);
  const [dateTo, setDateTo] = useState<Date | null>(null);
  
  // Dropdown states
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [locationSearchQuery, setLocationSearchQuery] = useState("");
  
  // Date picker states
  const [showFromDatePicker, setShowFromDatePicker] = useState(false);
  const [showToDatePicker, setShowToDatePicker] = useState(false);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    setLoading(true);
    try {
      console.log("=== FETCHING PRODUCTION REPORTS ===");
      console.log("API URL:", API_ENDPOINTS.GET_PRODUCTION_REPORT);
      
      const response = await fetch(API_ENDPOINTS.GET_PRODUCTION_REPORT);
      console.log("Response status:", response.status);
      console.log("Response ok:", response.ok);
      
      const data = await response.json();
      console.log("Response data:", data);
      console.log("Is Array?:", Array.isArray(data));
      console.log("Data length:", data?.length);
      
      if (Array.isArray(data)) {
        console.log("✅ Setting reports:", data.length, "items");
        console.log("First item structure:", data[0]);
        setReports(data);
      } else {
        console.log("❌ Data is not an array");
        console.log("Data type:", typeof data);
        console.log("Data keys:", Object.keys(data));
        Alert.alert("Error", "Failed to load production reports");
      }
    } catch (error) {
      console.error("❌ Fetch reports error:", error);
      console.error("Error message:", error.message);
      console.error("Error stack:", error.stack);
      Alert.alert("Error", "Network error while loading reports");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString('en-GB', {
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

  const getEntryTypeLabel = (type: string) => {
    return type === 'ISSUED' ? 'Issued' : 'Produced';
  };

  // Get unique values for filters
  const getUniqueUsers = () => {
    const users = [...new Set(reports.map(r => r.user_name))];
    return users.sort();
  };

  const getUniqueLocations = () => {
    const locations = [...new Set(reports.map(r => r.location).filter(Boolean))];
    return locations.sort();
  };

  // Filter users based on search
  const getFilteredUsers = () => {
    const users = getUniqueUsers();
    if (!userSearchQuery.trim()) return users;
    return users.filter(user => 
      user.toLowerCase().includes(userSearchQuery.toLowerCase())
    );
  };

  // Filter locations based on search
  const getFilteredLocations = () => {
    const locations = getUniqueLocations();
    if (!locationSearchQuery.trim()) return locations;
    return locations.filter(location => 
      location.toLowerCase().includes(locationSearchQuery.toLowerCase())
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

  // Filter reports based on all filters
  const getFilteredReports = () => {
    let filtered = reports;

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(report => 
        report.item_name.toLowerCase().includes(query) ||
        report.user_name.toLowerCase().includes(query) ||
        report.assignment_no.toString().includes(query) ||
        (report.location && report.location.toLowerCase().includes(query))
      );
    }

    // Entry type filter
    if (selectedEntryType) {
      filtered = filtered.filter(report => report.entry_type === selectedEntryType);
    }

    // User filter
    if (selectedUser) {
      filtered = filtered.filter(report => report.user_name === selectedUser);
    }

    // Location filter
    if (selectedLocation) {
      filtered = filtered.filter(report => report.location === selectedLocation);
    }

    // Date range filter
    if (dateFrom) {
      const fromDate = new Date(dateFrom);
      fromDate.setHours(0, 0, 0, 0);
      filtered = filtered.filter(report => {
        const reportDate = new Date(report.entry_date);
        reportDate.setHours(0, 0, 0, 0);
        return reportDate >= fromDate;
      });
    }

    if (dateTo) {
      const toDate = new Date(dateTo);
      toDate.setHours(23, 59, 59, 999);
      filtered = filtered.filter(report => {
        const reportDate = new Date(report.entry_date);
        return reportDate <= toDate;
      });
    }

    return filtered;
  };

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedEntryType(null);
    setSelectedUser(null);
    setSelectedLocation(null);
    setDateFrom(null);
    setDateTo(null);
    setUserSearchQuery("");
    setLocationSearchQuery("");
  };

  const hasActiveFilters = () => {
    return searchQuery || selectedEntryType || selectedUser || selectedLocation || dateFrom || dateTo;
  };

  // Export to Excel (CSV)
  const handleExportExcel = async () => {
    const dataToExport = getFilteredReports();
    
    if (dataToExport.length === 0) {
      Alert.alert("Info", "No data to export");
      return;
    }

    try {
      // Create CSV content
      let csvContent = "Issue ID,Item Name,User Name,Location,Type,Opening Stock,Qty,Remaining Qty,Date\n";
      
      dataToExport.forEach((report) => {
        const row = [
          report.assignment_no,
          `"${report.item_name}"`,
          `"${report.user_name}"`,
          `"${report.location || 'N/A'}"`,
          report.entry_type,
          report.opening_stock,
          report.entry_type === 'ISSUED' ? `-${report.qty}` : `+${report.qty}`,
          report.remaining_qty,
          `"${formatDate(report.entry_date)}"`
        ].join(',');
        csvContent += row + '\n';
      });

      if (Platform.OS === 'web') {
        // Web export
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `production_report_${Date.now()}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        Alert.alert("Success", "Excel file downloaded!");
      } else {
        // Mobile export
        const FileSystem = require('expo-file-system/legacy');
        const Sharing = require('expo-sharing');
        
        const fileName = `production_report_${Date.now()}.csv`;
        const fileUri = `${FileSystem.documentDirectory}${fileName}`;

        await FileSystem.writeAsStringAsync(fileUri, csvContent);
        
        const sharingAvailable = await Sharing.isAvailableAsync();
        
        if (sharingAvailable) {
          await Sharing.shareAsync(fileUri, {
            mimeType: 'text/csv',
            dialogTitle: 'Save Production Report',
          });
        } else {
          Alert.alert("Info", `File saved at: ${fileUri}`);
        }
      }
    } catch (error: any) {
      console.error("Export error:", error);
      Alert.alert("Error", `Export failed: ${error.message}`);
    }
  };

  // Download PDF
  const handleDownloadPDF = async () => {
    const dataToExport = getFilteredReports();
    
    if (dataToExport.length === 0) {
      Alert.alert("Info", "No data to export");
      return;
    }

    try {
      if (Platform.OS === 'web') {
        // Web PDF generation using HTML
        const htmlContent = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <title>Production Report</title>
            <style>
              body { font-family: Arial, sans-serif; padding: 20px; }
              h1 { color: #333; text-align: center; }
              table { width: 100%; border-collapse: collapse; margin-top: 20px; }
              th, td { border: 1px solid #ddd; padding: 8px; text-align: left; font-size: 12px; }
              th { background-color: #f8f9fa; font-weight: bold; }
              tr:nth-child(even) { background-color: #f9f9f9; }
              .issued { color: #dc3545; font-weight: 600; }
              .produced { color: #28a745; font-weight: 600; }
              .remaining { color: #007AFF; font-weight: 700; }
            </style>
          </head>
          <body>
            <h1>Production Report</h1>
            <p>Generated on: ${new Date().toLocaleString()}</p>
            <p>Total Records: ${dataToExport.length}</p>
            <table>
              <thead>
                <tr>
                  <th>Issue ID</th>
                  <th>Item Name</th>
                  <th>User Name</th>
                  <th>Location</th>
                  <th>Type</th>
                  <th>Opening</th>
                  <th>Qty</th>
                  <th>Remaining</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                ${dataToExport.map(report => `
                  <tr>
                    <td>${report.assignment_no}</td>
                    <td>${report.item_name}</td>
                    <td>${report.user_name}</td>
                    <td>${report.location || 'N/A'}</td>
                    <td class="${report.entry_type === 'ISSUED' ? 'issued' : 'produced'}">${report.entry_type}</td>
                    <td>${report.opening_stock}</td>
                    <td class="${report.entry_type === 'ISSUED' ? 'issued' : 'produced'}">
                      ${report.entry_type === 'ISSUED' ? '-' : '+'}${report.qty}
                    </td>
                    <td class="remaining">${report.remaining_qty}</td>
                    <td>${formatDate(report.entry_date)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </body>
          </html>
        `;

        // Open in new window for printing/saving as PDF
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.write(htmlContent);
          printWindow.document.close();
          printWindow.focus();
          setTimeout(() => {
            printWindow.print();
          }, 250);
        }
      } else {
        // Mobile - Export detailed CSV instead of PDF
        Alert.alert(
          "Export Report",
          "PDF generation requires additional setup. Would you like to export as Excel instead?",
          [
            { text: "Cancel", style: "cancel" },
            { text: "Export Excel", onPress: () => handleExportExcel() }
          ]
        );
      }
    } catch (error: any) {
      console.error("PDF error:", error);
      Alert.alert("Error", `PDF generation failed: ${error.message}`);
    }
  };

  if (loading && reports.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Production Report</Text>
          <View style={{ width: 24 }} />
        </View>
        
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading reports...</Text>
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
        <Text style={styles.headerTitle}>Production Report</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={handleExportExcel} style={styles.exportBtn}>
            <Ionicons name="document-text-outline" size={20} color="#28a745" />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleDownloadPDF} style={styles.exportBtn}>
            <Ionicons name="download-outline" size={20} color="#dc3545" />
          </TouchableOpacity>
          <TouchableOpacity onPress={fetchReports} style={styles.refreshBtn}>
            <Ionicons name="refresh" size={20} color="#333" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={{ flexGrow: 1 }}>
        {/* Search and Filters Section */}
        {reports.length > 0 && (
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

            {/* Filters Row: Entry Type, User, Location in one line */}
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
                    setShowLocationDropdown(false);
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

              {/* Location Filter */}
              <View style={styles.filterColumn}>
                <Text style={styles.filterLabel}>Location</Text>
                <TouchableOpacity
                  style={styles.filterDropdownBtn}
                  onPress={() => {
                    setShowLocationDropdown(!showLocationDropdown);
                    setShowUserDropdown(false);
                    setLocationSearchQuery("");
                  }}
                >
                  <Text style={styles.filterDropdownText} numberOfLines={1}>
                    {selectedLocation || 'All'}
                  </Text>
                  <Ionicons 
                    name={showLocationDropdown ? "chevron-up" : "chevron-down"} 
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

            {/* Location Dropdown with Search */}
            {showLocationDropdown && (
              <View style={styles.dropdownContainer}>
                <View style={styles.dropdownSearchContainer}>
                  <Ionicons name="search" size={16} color="#999" />
                  <TextInput
                    style={styles.dropdownSearchInput}
                    placeholder="Search locations..."
                    value={locationSearchQuery}
                    onChangeText={setLocationSearchQuery}
                    placeholderTextColor="#999"
                  />
                </View>
                <ScrollView style={styles.dropdownList} nestedScrollEnabled>
                  <TouchableOpacity
                    style={[styles.dropdownItem, !selectedLocation && styles.dropdownItemActive]}
                    onPress={() => {
                      setSelectedLocation(null);
                      setShowLocationDropdown(false);
                      setLocationSearchQuery("");
                    }}
                  >
                    <Text style={[
                      styles.dropdownItemText,
                      !selectedLocation && styles.dropdownItemTextActive
                    ]}>
                      All Locations
                    </Text>
                    {!selectedLocation && <Ionicons name="checkmark" size={18} color="#007AFF" />}
                  </TouchableOpacity>
                  {getFilteredLocations().map((location) => (
                    <TouchableOpacity
                      key={location}
                      style={[styles.dropdownItem, selectedLocation === location && styles.dropdownItemActive]}
                      onPress={() => {
                        setSelectedLocation(location);
                        setShowLocationDropdown(false);
                        setLocationSearchQuery("");
                      }}
                    >
                      <Text style={[
                        styles.dropdownItemText,
                        selectedLocation === location && styles.dropdownItemTextActive
                      ]}>
                        {location}
                      </Text>
                      {selectedLocation === location && <Ionicons name="checkmark" size={18} color="#007AFF" />}
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Date Range with Calendar Pickers */}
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

        {/* Data Table */}
        <View style={styles.tableCard}>
          <View style={styles.tableHeader}>
            <Text style={styles.tableTitle}>
              Production Reports
            </Text>
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{getFilteredReports().length}</Text>
            </View>
          </View>
          
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#007AFF" />
              <Text style={styles.loadingText}>Loading reports...</Text>
            </View>
          ) : getFilteredReports().length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={true} style={styles.horizontalScroll}>
              <View style={styles.dataTable}>
                {/* Table Header */}
                <View style={styles.tableHeaderRow}>
                  <Text style={[styles.tableHeaderCell, styles.colIssueId]}>Issue ID</Text>
                  <Text style={[styles.tableHeaderCell, styles.colItemName]}>Item Name</Text>
                  <Text style={[styles.tableHeaderCell, styles.colUserName]}>User Name</Text>
                  <Text style={[styles.tableHeaderCell, styles.colLocation]}>Location</Text>
                  <Text style={[styles.tableHeaderCell, styles.colType]}>Type</Text>
                  <Text style={[styles.tableHeaderCell, styles.colOpening]}>Opening</Text>
                  <Text style={[styles.tableHeaderCell, styles.colQty]}>Qty</Text>
                  <Text style={[styles.tableHeaderCell, styles.colRemaining]}>Remaining</Text>
                  <Text style={[styles.tableHeaderCell, styles.colDate]}>Date</Text>
                </View>

                {/* Table Data Rows */}
                <ScrollView style={styles.tableBody}>
                  {getFilteredReports().map((report, index) => (
                    <View 
                      key={report.id} 
                      style={[
                        styles.tableDataRow,
                        index % 2 === 0 ? styles.evenRow : styles.oddRow
                      ]}
                    >
                      <Text style={[styles.tableDataCell, styles.colIssueId]}>
                        {report.assignment_no}
                      </Text>
                      <Text style={[styles.tableDataCell, styles.colItemName]} numberOfLines={2}>
                        {report.item_name}
                      </Text>
                      <Text style={[styles.tableDataCell, styles.colUserName]} numberOfLines={1}>
                        {report.user_name}
                      </Text>
                      <Text style={[styles.tableDataCell, styles.colLocation]} numberOfLines={1}>
                        {report.location || 'N/A'}
                      </Text>
                      <Text style={[
                        styles.tableDataCell, 
                        styles.colType,
                        report.entry_type === 'ISSUED' ? styles.issuedText : styles.producedText
                      ]}>
                        {report.entry_type === 'ISSUED' ? 'ISSUED' : 'PRODUCED'}
                      </Text>
                      <Text style={[styles.tableDataCell, styles.colOpening]}>
                        {report.opening_stock}
                      </Text>
                      <Text style={[
                        styles.tableDataCell, 
                        styles.colQty,
                        report.entry_type === 'ISSUED' ? styles.issuedQty : styles.producedQty
                      ]}>
                        {report.entry_type === 'ISSUED' ? '-' : '+'}{report.qty}
                      </Text>
                      <Text style={[
                        styles.tableDataCell, 
                        styles.colRemaining,
                        styles.remainingQty
                      ]}>
                        {report.remaining_qty}
                      </Text>
                      <Text style={[styles.tableDataCell, styles.colDate]} numberOfLines={2}>
                        {formatDate(report.entry_date)}
                      </Text>
                    </View>
                  ))}
                </ScrollView>
              </View>
            </ScrollView>
          ) : reports.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="document-outline" size={80} color="#ccc" />
              <Text style={styles.emptyText}>No production reports found</Text>
              <Text style={styles.emptySubtext}>Reports will appear here when items are issued or produced</Text>
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="search-outline" size={60} color="#ccc" />
              <Text style={styles.emptyText}>No matching reports</Text>
              <Text style={styles.emptySubtext}>Try adjusting your search</Text>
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
    flex: 1,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  exportBtn: {
    padding: 4,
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
  // Filters in one row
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
  // Dropdown with search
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
  // Date Range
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
  // Table Card
  tableCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 0,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    flex: 1,
  },
  tableHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 0,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "#f8f9fa",
    borderBottomWidth: 1,
    borderBottomColor: "#dee2e6",
  },
  tableTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
  },
  countBadge: {
    backgroundColor: "#007AFF",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  countBadgeText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#fff",
  },
  // Horizontal Scroll Container
  horizontalScroll: {
    flex: 1,
  },
  // Data Table
  dataTable: {
    flex: 1,
  },
  tableBody: {
    flex: 1,
  },
  tableHeaderRow: {
    flexDirection: "row",
    backgroundColor: "#f8f9fa",
    borderBottomWidth: 2,
    borderBottomColor: "#dee2e6",
  },
  tableHeaderCell: {
    paddingVertical: 12,
    paddingHorizontal: 10,
    fontSize: 12,
    fontWeight: "bold",
    color: "#495057",
    borderRightWidth: 1,
    borderRightColor: "#dee2e6",
  },
  tableDataRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  evenRow: {
    backgroundColor: "#fff",
  },
  oddRow: {
    backgroundColor: "#f9f9f9",
  },
  tableDataCell: {
    paddingVertical: 12,
    paddingHorizontal: 10,
    fontSize: 12,
    color: "#333",
    borderRightWidth: 1,
    borderRightColor: "#f0f0f0",
  },
  // Column Widths - Fixed for horizontal scroll
  colIssueId: {
    width: 80,
  },
  colItemName: {
    width: 150,
  },
  colUserName: {
    width: 120,
  },
  colLocation: {
    width: 120,
  },
  colType: {
    width: 90,
  },
  colOpening: {
    width: 80,
  },
  colQty: {
    width: 70,
  },
  colRemaining: {
    width: 90,
  },
  colDate: {
    width: 140,
  },
  issuedText: {
    color: "#dc3545",
    fontWeight: "600",
  },
  producedText: {
    color: "#28a745",
    fontWeight: "600",
  },
  issuedQty: {
    color: "#dc3545",
    fontWeight: "600",
  },
  producedQty: {
    color: "#28a745",
    fontWeight: "600",
  },
  remainingQty: {
    color: "#007AFF",
    fontWeight: "700",
  },
  // Empty States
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
