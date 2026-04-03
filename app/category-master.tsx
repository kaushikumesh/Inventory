import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useState } from "react";
import { Animated, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function CategoryMaster() {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarAnim] = useState(new Animated.Value(0));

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

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      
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

      <LinearGradient
        colors={["#667eea", "#764ba2"]}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={toggleSidebar} style={styles.menuBtn}>
            <Ionicons name="menu" size={28} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}> Master</Text>
          <View style={styles.placeholder} />
        </View>
      </LinearGradient>

      <ScrollView style={styles.content}>
        <Text style={styles.sectionTitle}>Master Data</Text>

        <View style={styles.cardsContainer}>
          <TouchableOpacity 
            style={styles.categoryCard}
            onPress={() => router.push("/item-master")}
          >
            <View style={[styles.iconContainer, { backgroundColor: "#667eea" }]}>
              <Ionicons name="pricetags" size={40} color="#fff" />
            </View>
            <Text style={styles.categoryWeight}>Item Master</Text>
            <Text style={styles.categoryLabel}>Manage Items</Text>
            <View style={styles.arrowContainer}>
              <Ionicons name="arrow-forward" size={20} color="#667eea" />
            </View>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.categoryCard}
            onPress={() => router.push("/location-master")}
          >
            <View style={[styles.iconContainer, { backgroundColor: "#f093fb" }]}>
              <Ionicons name="location" size={40} color="#fff" />
            </View>
            <Text style={styles.categoryWeight}>Location Master</Text>
            <Text style={styles.categoryLabel}>Manage Locations</Text>
            <View style={styles.arrowContainer}>
              <Ionicons name="arrow-forward" size={20} color="#f093fb" />
            </View>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.categoryCard}
            onPress={() => router.push("/stock-management")}
          >
            <View style={[styles.iconContainer, { backgroundColor: "#17a2b8" }]}>
              <Ionicons name="cube" size={40} color="#fff" />
            </View>
            <Text style={styles.categoryWeight}>Stock Master</Text>
            <Text style={styles.categoryLabel}>Manage Stock</Text>
            <View style={styles.arrowContainer}>
              <Ionicons name="arrow-forward" size={20} color="#17a2b8" />
            </View>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.categoryCard}
            onPress={() => router.push("/ledger-master")}
          >
            <View style={[styles.iconContainer, { backgroundColor: "#28a745" }]}>
              <Ionicons name="book" size={40} color="#fff" />
            </View>
            <Text style={styles.categoryWeight}>Ledger Master</Text>
            <Text style={styles.categoryLabel}>View Ledger</Text>
            <View style={styles.arrowContainer}>
              <Ionicons name="arrow-forward" size={20} color="#28a745" />
            </View>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.categoryCard}
            onPress={() => router.push("/production-report")}
          >
            <View style={[styles.iconContainer, { backgroundColor: "#ffc107" }]}>
              <Ionicons name="document-text" size={40} color="#fff" />
            </View>
            <Text style={styles.categoryWeight}>Production Report</Text>
            <Text style={styles.categoryLabel}>View Reports</Text>
            <View style={styles.arrowContainer}>
              <Ionicons name="arrow-forward" size={20} color="#ffc107" />
            </View>
          </TouchableOpacity>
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
  sidebar: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 250,
    backgroundColor: "#667eea",
    zIndex: 1000,
    paddingTop: 50,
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
    paddingTop: 20,
    paddingBottom: 30,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  menuBtn: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 16,
  },
  cardsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    justifyContent: "flex-start",
  },
  categoryCard: {
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 24,
    width: "48%",
    minWidth: 150,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    marginBottom: 16,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  categoryInfo: {
    flex: 1,
    marginLeft: 0,
    alignItems: "center",
  },
  categoryWeight: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    textAlign: "center",
    marginBottom: 6,
  },
  categoryLabel: {
    fontSize: 13,
    color: "#666",
    textAlign: "center",
    marginBottom: 12,
  },
  arrowContainer: {
    marginTop: 8,
  },
});
