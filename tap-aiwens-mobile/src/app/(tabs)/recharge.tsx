
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { API_BASE_URL } from "../../lib/config";

type Country = {
  name: string;
  isoName: string;
};

export default function RechargeScreen() {
  const [countries, setCountries] = useState<Country[]>([]);
  const [country, setCountry] = useState("Haiti");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadCountries() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_BASE_URL}/api/reloadly/countries`
        );
        const data = await response.json();

        if (!response.ok || !data.success || !Array.isArray(data.countries)) {
          throw new Error(data.message || "Could not load countries.");
        }

        const loaded = data.countries
          .filter(
            (item: any) =>
              typeof item.name === "string" &&
              typeof item.isoName === "string"
          )
          .map((item: any) => ({
            name: item.name,
            isoName: item.isoName,
          }))
          .sort((a: Country, b: Country) =>
            a.name.localeCompare(b.name)
          );

        setCountries(loaded);

        if (!loaded.some((item: Country) => item.name === "Haiti") && loaded.length) {
          setCountry(loaded[0].name);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load countries."
        );
      } finally {
        setLoading(false);
      }
    }

    loadCountries();
  }, []);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.brand}>TAP AIWENS</Text>
        <Text style={styles.heroTitle}>Send Airtime Anywhere</Text>
        <Text style={styles.heroText}>
          Recharge your loved ones around the world.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Mobile Recharge</Text>
        <Text style={styles.subtitle}>
          Enter the recipient's details below.
        </Text>

        <Text style={styles.label}>Destination Country</Text>

        {loading ? (
          <ActivityIndicator size="large" color="#2563eb" />
        ) : (
          <ScrollView style={styles.countryList} nestedScrollEnabled>
            {countries.map((item) => (
              <Text
                key={item.isoName}
                onPress={() => setCountry(item.name)}
                style={[
                  styles.countryOption,
                  country === item.name && styles.selectedCountry,
                ]}
              >
                {country === item.name ? "✓  " : ""}
                {item.name}
              </Text>
            ))}
          </ScrollView>
        )}

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Text style={styles.label}>Recipient Phone Number</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter phone number"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
        />

        <Text style={styles.selectedText}>
          Selected country: {country}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#f4f7fc",
  },
  content: {
    paddingBottom: 30,
  },
  hero: {
    backgroundColor: "#0b2450",
    padding: 28,
    paddingTop: 45,
  },
  brand: {
    color: "#93c5fd",
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 2,
    marginBottom: 18,
  },
  heroTitle: {
    color: "#ffffff",
    fontSize: 27,
    fontWeight: "800",
  },
  heroText: {
    color: "#dbeafe",
    fontSize: 15,
    marginTop: 10,
  },
  card: {
    backgroundColor: "#ffffff",
    margin: 16,
    padding: 20,
    borderRadius: 18,
    elevation: 3,
  },
  title: {
    fontSize: 23,
    fontWeight: "800",
    color: "#111827",
  },
  subtitle: {
    color: "#64748b",
    marginTop: 6,
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
    color: "#374151",
    marginTop: 18,
    marginBottom: 9,
  },
  countryList: {
    maxHeight: 190,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 12,
  },
  countryOption: {
    padding: 13,
    color: "#374151",
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  selectedCountry: {
    backgroundColor: "#eff6ff",
    color: "#1d4ed8",
    fontWeight: "800",
  },
  input: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    backgroundColor: "#f9fafb",
    padding: 15,
    borderRadius: 12,
    fontSize: 16,
  },
  selectedText: {
    color: "#2563eb",
    marginTop: 18,
    fontWeight: "600",
  },
  error: {
    color: "#dc2626",
    marginTop: 10,
  },
});
