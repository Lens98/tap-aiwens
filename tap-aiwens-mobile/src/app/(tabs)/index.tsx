
import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { supabase } from "../../lib/supabase";

export default function CustomerHome() {
  const [name, setName] = useState("Customer");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadCustomer() {
      const { data } = await supabase.auth.getUser();

      if (data.user) {
        setEmail(data.user.email || "");
        setName(
          data.user.user_metadata?.full_name ||
          data.user.email?.split("@")[0] ||
          "Customer"
        );
      }

      setLoading(false);
    }

    loadCustomer();
  }, []);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>🌍 Tap Aiwens</Text>
        <Text style={styles.menu}>☰</Text>
      </View>

      <View style={styles.hero}>
        <Text style={styles.badge}>🟢 CUSTOMER DASHBOARD</Text>

        <Text style={styles.welcome}>
          Welcome back,{"\n"}{name}!
        </Text>

        <Text style={styles.description}>
          Manage your account, send mobile credit,
          and keep track of your recharge activity.
        </Text>

        <Pressable style={styles.rechargeButton}>
          <Text style={styles.rechargeText}>
            ＋  Start a Recharge
          </Text>
        </Pressable>
      </View>

      <View style={styles.account}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {name.charAt(0).toUpperCase()}
          </Text>
        </View>

        <View style={styles.accountInfo}>
          <Text style={styles.smallLabel}>ACCOUNT HOLDER</Text>
          <Text style={styles.customerName}>{name}</Text>
          <Text style={styles.email}>{email}</Text>
        </View>

        <Text style={styles.signedIn}>● Signed In</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>EXPLORE OUR SERVICES</Text>
        <Text style={styles.sectionTitle}>
          What would you like to do?
        </Text>

        <View style={styles.grid}>
          <ServiceCard icon="📱" title="New Recharge"
            description="Send airtime worldwide" />
          <ServiceCard icon="🌐" title="Data Bundles"
            description="Buy mobile data packages" />
          <ServiceCard icon="📋" title="My Transactions"
            description="View your order history" />
          <ServiceCard icon="💳" title="Payment Methods"
            description="Manage your saved cards" />
          <ServiceCard icon="🎧" title="Customer Support"
            description="Get help with your account" />
        </View>
      </View>

      <View style={styles.promo}>
        <Text style={styles.promoLabel}>STAY CONNECTED</Text>
        <Text style={styles.promoTitle}>
          Send mobile credit worldwide.
        </Text>
        <Text style={styles.promoDescription}>
          Airtime and data bundles for your family
          and friends, anytime.
        </Text>
        <Text style={styles.promoLink}>Recharge Now →</Text>
      </View>

      {loading && (
        <ActivityIndicator style={styles.loader} />
      )}
    </ScrollView>
  );
}

function ServiceCard({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardIcon}>{icon}</Text>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.cardDescription}>{description}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FB",
  },
  header: {
    backgroundColor: "#10182B",
    paddingHorizontal: 22,
    paddingVertical: 22,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  logo: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "bold",
  },
  menu: {
    color: "#FFFFFF",
    fontSize: 28,
  },
  hero: {
    backgroundColor: "#123E91",
    padding: 25,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  badge: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "bold",
    marginBottom: 30,
  },
  welcome: {
    color: "#FFFFFF",
    fontSize: 34,
    fontWeight: "bold",
    marginBottom: 18,
  },
  description: {
    color: "#E1E9FF",
    fontSize: 16,
    lineHeight: 25,
    marginBottom: 25,
  },
  rechargeButton: {
    backgroundColor: "#8A32E8",
    padding: 18,
    borderRadius: 35,
    alignItems: "center",
  },
  rechargeText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  account: {
    backgroundColor: "#FFFFFF",
    margin: 18,
    padding: 16,
    borderRadius: 18,
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    backgroundColor: "#6844E8",
    width: 52,
    height: 52,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "bold",
  },
  accountInfo: {
    flex: 1,
    marginLeft: 12,
  },
  smallLabel: {
    color: "#8490A3",
    fontSize: 10,
    fontWeight: "bold",
  },
  customerName: {
    color: "#202A3A",
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 4,
  },
  email: {
    color: "#8490A3",
    fontSize: 11,
    marginTop: 3,
  },
  signedIn: {
    color: "#239B62",
    fontSize: 10,
    fontWeight: "bold",
  },
  section: {
    paddingHorizontal: 18,
    marginTop: 12,
  },
  sectionLabel: {
    color: "#315FBA",
    fontSize: 12,
    fontWeight: "bold",
  },
  sectionTitle: {
    color: "#202A3A",
    fontSize: 22,
    fontWeight: "bold",
    marginTop: 8,
    marginBottom: 18,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  card: {
    backgroundColor: "#FFFFFF",
    width: "48%",
    padding: 16,
    borderRadius: 16,
    marginBottom: 14,
    minHeight: 135,
  },
  cardIcon: {
    fontSize: 25,
    marginBottom: 12,
  },
  cardTitle: {
    color: "#202A3A",
    fontWeight: "bold",
    fontSize: 14,
  },
  cardDescription: {
    color: "#8490A3",
    fontSize: 12,
    marginTop: 7,
    lineHeight: 18,
  },
  promo: {
    backgroundColor: "#173D82",
    margin: 18,
    padding: 22,
    borderRadius: 20,
  },
  promoLabel: {
    color: "#C8D8FF",
    fontSize: 11,
    fontWeight: "bold",
  },
  promoTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "bold",
    marginTop: 10,
  },
  promoDescription: {
    color: "#E1E9FF",
    fontSize: 13,
    marginTop: 10,
    lineHeight: 20,
  },
  promoLink: {
    color: "#FFFFFF",
    backgroundColor: "#315FBA",
    padding: 14,
    borderRadius: 12,
    textAlign: "center",
    marginTop: 18,
    fontWeight: "bold",
  },
  loader: {
    margin: 20,
  },
});
