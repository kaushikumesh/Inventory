import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Animated,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";
import { API_ENDPOINTS } from "../config/api";

interface AssignmentSummary {
  total_assigned: number;
  total_returned: number;
  still_issued: number;
}

export default function UserDashboard() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const userName = params.name || "user1";
  const currentUserId = params.user_id ? parseInt(params.user_id as string) : 1; // Use actual user ID
  
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarAnim] = useState(new Animated.Value(0));
  const [summary, setSummary] = useState<AssignmentSummary | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [userLocationId, setUserLocationId] = useState<number | null>(null);

  useEffect(() => {
    fetchAssignmentSummary();
    fetchUserLocation();
  }, [currentUserId]);

  const fetchUserLocation = async () => {
    try {
      console.log("=== FETCHING USER LOCATION ===");
      console.log("Fetching user with ID:", currentUserId);
      
      // Try to fetch single user first
      let url = `${API_ENDPOINTS.GET_USERS}/${currentUserId}`;
      console.log("Trying URL:", url);
      
      let response = await fetch(url);
      console.log("Response status:", response.status);
      
      let data = await response.json();
      console.log("Response data:", data);
      
      if (data.success && data.user) {
        console.log("✅ User found!");
        console.log("User location_id:", data.user.location_id);
        console.log("User location_id type:", typeof data.user.location_id);
        
        if (data.user.location_id) {
          setUserLocationId(data.user.location_id);
        } else {
          console.warn("⚠️ User found but location_id is missing or null");
          console.warn("Backend needs to be updated to return location_id in user response");
          console.warn("See BACKEND_GET_USER_FIX.md for details");
        }
      } else if (data.users && data.users.length > 0) {
        // Fallback: if response has users array, find the current user
        const user = data.users.find((u: any) => u.id === currentUserId);
        if (user) {
          console.log("✅ User found in array!");
          console.log("User location_id:", user.location_id);
          if (user.location_id) {
            setUserLocationId(user.location_id);
          } else {
            console.warn("⚠️ User found but location_id is missing or null");
          }
        } else {
          console.error("❌ User not found in users array");
        }
      } else if (!response.ok) {
        // If single user endpoint fails, try getting all users
        console.log("Single user endpoint failed, trying to get all users...");
        url = API_ENDPOINTS.GET_USERS;
        console.log("Trying URL:", url);
        
        response = await fetch(url);
        data = await response.json();
        console.log("All users response:", data);
        
        if (data.success && data.users && data.users.length > 0) {
          const user = data.users.find((u: any) => u.id === currentUserId);
          if (user) {
            console.log("✅ User found in all users!");
            console.log("User location_id:", user.location_id);
            if (user.location_id) {
              setUserLocationId(user.location_id);
            } else {
              console.warn("⚠️ User found but location_id is missing or null");
            }
          } else {
            console.error("❌ User not found in all users");
          }
        }
      } else {
        console.error("❌ User not found in response");
      }
    } catch (error) {
      console.error("❌ Error fetching user location:", error);
    }
  };

  const fetchAssignmentSummary = async () => {
    try {
      setLoadingSummary(true);
      const response = await fetch(`${API_ENDPOINTS.GET_USER_ASSIGNMENT_SUMMARY}?user_id=${currentUserId}`);
      const data = await response.json();
      
      if (data.success) {
        setSummary({
          total_assigned: data.total_assigned || 0,
          total_returned: data.total_returned || 0,
          still_issued: data.still_issued || 0,
        });
      }
    } catch (error) {
      console.error("Error fetching summary:", error);
    } finally {
      setLoadingSummary(false);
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

  const handleLogout = () => {
    router.replace("/");
  };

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
            console.log("Navigating to assign with location_id:", userLocationId);
            router.push({
              pathname: "/assign",
              params: { 
                user: userName, 
                name: userName,
                user_id: currentUserId,
                location_id: userLocationId
              }
            });
          }}
        >
          <Ionicons name="construct-outline" size={24} color="#fff" />
          <Text style={styles.sidebarItemText}>Issue</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.sidebarItem}
          onPress={() => {
            toggleSidebar();
            router.push({
              pathname: "/history",
              params: { 
                user: userName, 
                name: userName,
                user_id: currentUserId 
              }
            });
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

      {/* Main Content */}
      <View style={styles.header}>
        <TouchableOpacity onPress={toggleSidebar} style={styles.menuBtn}>
          <Ionicons name="menu" size={28} color="#333" />
        </TouchableOpacity>
        <Text style={styles.welcomeText}>Welcome {userName}</Text>
      </View>

      {/* Summary Section */}
      <ScrollView style={styles.content}>
        {loadingSummary ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={styles.loadingText}>Loading summary...</Text>
          </View>
        ) : summary ? (
          <View style={styles.summaryContainer}>
            <Text style={styles.summaryTitle}>📊 Issue Summary</Text>
            
            <View style={styles.summaryGrid}>
              {/* Issued Card */}
              <View style={[styles.summaryCard, styles.assignedCard]}>
                <Text style={styles.summaryCardIcon}>📦</Text>
                <Text style={styles.summaryCardValue}>{summary.total_assigned}</Text>
                <Text style={styles.summaryCardLabel}>Issued</Text>
              </View>

              {/* Produced Card */}
              <View style={[styles.summaryCard, styles.returnedCard]}>
                <Text style={styles.summaryCardIcon}>✅</Text>
                <Text style={styles.summaryCardValue}>{summary.total_returned}</Text>
                <Text style={styles.summaryCardLabel}>Produced</Text>
              </View>

              {/* Remaining Card */}
              <View style={[styles.summaryCard, styles.remainingCard]}>
                <Text style={styles.summaryCardIcon}>⏳</Text>
                <Text style={styles.summaryCardValue}>{summary.still_issued}</Text>
                <Text style={styles.summaryCardLabel}>Remaining</Text>
              </View>
            </View>

            {/* Quick Stats */}
            <View style={styles.statsContainer}>
              <Text style={styles.statsTitle}>Quick Stats</Text>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Production Rate:</Text>
                <Text style={styles.statValue}>
                  {summary.total_assigned > 0 
                    ? Math.round((summary.total_returned / summary.total_assigned) * 100) 
                    : 0}%
                </Text>
              </View>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Pending Production:</Text>
                <Text style={styles.statValue}>{summary.still_issued} items</Text>
              </View>
            </View>

            {/* Action Buttons */}
            <View style={styles.actionButtonsContainer}>
              <TouchableOpacity 
                style={[styles.actionButton, styles.assignButton]}
                onPress={() => {
                  console.log("Navigating to assign with location_id:", userLocationId);
                  router.push({
                    pathname: "/assign",
                    params: { 
                      user: userName, 
                      name: userName,
                      user_id: currentUserId,
                      location_id: userLocationId
                    }
                  });
                }}
              >
                <Ionicons name="construct-outline" size={20} color="#fff" />
                <Text style={styles.actionButtonText}>Issue Items</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.actionButton, styles.productionButton]}
                onPress={() => {
                  router.push({
                    pathname: "/assign",
                    params: { 
                      user: userName, 
                      name: userName,
                      user_id: currentUserId,
                      location_id: userLocationId
                    }
                  });
                }}
              >
                <Ionicons name="build-outline" size={20} color="#fff" />
                <Text style={styles.actionButtonText}>Produce Items</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.actionButton, styles.historyButton]}
                onPress={() => {
                  router.push({
                    pathname: "/history",
                    params: { 
                      user: userName, 
                      name: userName,
                      user_id: currentUserId 
                    }
                  });
                }}
              >
                <Ionicons name="time-outline" size={20} color="#fff" />
                <Text style={styles.actionButtonText}>View History</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.actionButton, { backgroundColor: '#9C27B0' }]}
                onPress={() => {
                  handleLogout();
                }}
              >
                <Ionicons name="log-out-outline" size={20} color="#fff" />
                <Text style={styles.actionButtonText}>Logout</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.emptyContent}>
            <Ionicons name="document-text-outline" size={80} color="#ccc" />
            <Text style={styles.emptyText}>No issues yet</Text>
            <Text style={styles.emptySubtext}>Start by issuing items</Text>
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
  sidebarItemText: {
    fontSize: 16,
    color: "#fff",
    marginLeft: 15,
  },
  header: {
    flexDirection: "row",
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
  welcomeText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
  },
  content: {
    flex: 1,
    padding: 16,
  },
  loadingContainer: {
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: "#666",
  },
  summaryContainer: {
    marginBottom: 20,
  },
  summaryTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 16,
    textAlign: "center",
  },
  summaryGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
    gap: 12,
  },
  summaryCard: {
    flex: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  assignedCard: {
    backgroundColor: "#E3F2FD",
    borderLeftWidth: 4,
    borderLeftColor: "#2196F3",
  },
  returnedCard: {
    backgroundColor: "#E8F5E9",
    borderLeftWidth: 4,
    borderLeftColor: "#4CAF50",
  },
  remainingCard: {
    backgroundColor: "#FFF3E0",
    borderLeftWidth: 4,
    borderLeftColor: "#FF9800",
  },
  summaryCardIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  summaryCardValue: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 4,
  },
  summaryCardLabel: {
    fontSize: 12,
    color: "#666",
    fontWeight: "500",
  },
  statsContainer: {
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
  statsTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 12,
  },
  statRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  statLabel: {
    fontSize: 14,
    color: "#666",
  },
  statValue: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#333",
  },
  actionButtonsContainer: {
    gap: 12,
    marginBottom: 20,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 8,
    gap: 8,
  },
  assignButton: {
    backgroundColor: "#2196F3",
  },
  productionButton: {
    backgroundColor: "#FF9800",
  },
  historyButton: {
    backgroundColor: "#4CAF50",
  },
  actionButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  emptyContent: {
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 100,
  },
  emptyText: {
    fontSize: 16,
    color: "#999",
    marginTop: 20,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#bbb",
    marginTop: 8,
  },
});