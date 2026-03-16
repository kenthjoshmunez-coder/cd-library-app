import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type CD = {
  id: string;
  title: string;
  artist: string;
  copies: number;
};

type BorrowedCD = {
  id: string;
  title: string;
  borrower: string;
  borrowDate: string;
  dueDate: string;
};

export default function HomeScreen() {
  const [cds, setCds] = useState<CD[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [newArtist, setNewArtist] = useState("");
  const [newCopies, setNewCopies] = useState("");
  const [borrowed, setBorrowed] = useState<BorrowedCD[]>([]);
  const [borrower, setBorrower] = useState("");
  const [selectedCD, setSelectedCD] = useState<string | null>(null);
  const [income, setIncome] = useState(0);
  const [totalBorrowed, setTotalBorrowed] = useState(0);

  const PENALTY_PER_DAY = 2;

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    saveData();
  }, [cds, borrowed, income, totalBorrowed]);

  const loadData = async () => {
    const data = await AsyncStorage.getItem("cdData");

    if (data) {
      const parsed = JSON.parse(data);
      setCds(parsed.cds || []);
      setBorrowed(parsed.borrowed || []);
      setIncome(parsed.income || 0);
      setTotalBorrowed(parsed.totalBorrowed || 0);
    } else {
      initializeCDs();
    }
  };

  const saveData = async () => {
    const data = { cds, borrowed, income, totalBorrowed };
    await AsyncStorage.setItem("cdData", JSON.stringify(data));
  };

  const initializeCDs = () => {
    setCds([
      { id: "1", title: "Thriller", artist: "Michael Jackson", copies: 3 },
      { id: "2", title: "Back in Black", artist: "AC/DC", copies: 2 },
      { id: "3", title: "21", artist: "Adele", copies: 4 },
      { id: "4", title: "Paranoia", artist: "The Marias", copies: 5 },
    ]);
  };

  const borrowCD = () => {
    if (!selectedCD || borrower.trim() === "") {
      Alert.alert("Enter borrower name and select CD");
      return;
    }

    const cd = cds.find((c) => c.id === selectedCD);

    if (!cd || cd.copies === 0) {
      Alert.alert("CD not available");
      return;
    }

    const borrowDate = new Date();
    const dueDate = new Date();
    dueDate.setDate(borrowDate.getDate() + 7);

    const newBorrow = {
      id: Date.now().toString(),
      title: cd.title,
      borrower,
      borrowDate: borrowDate.toDateString(),
      dueDate: dueDate.toDateString(),
    };

    setBorrowed([...borrowed, newBorrow]);

    setCds(
      cds.map((c) =>
        c.id === selectedCD ? { ...c, copies: c.copies - 1 } : c,
      ),
    );

    setTotalBorrowed(totalBorrowed + 1);
    setBorrower("");
  };

  const returnCD = (item: BorrowedCD) => {
    const today = new Date();
    const due = new Date(item.dueDate);

    let penalty = 0;

    if (today > due) {
      const diff = Math.ceil(
        (today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24),
      );
      penalty = diff * PENALTY_PER_DAY;
      setIncome(income + penalty);
    }

    Alert.alert("Returned", `Penalty: PHP ${penalty}`);

    setBorrowed(borrowed.filter((b) => b.id !== item.id));

    setCds(
      cds.map((c) =>
        c.title === item.title ? { ...c, copies: c.copies + 1 } : c,
      ),
    );
  };

  const addNewCD = () => {
    if (newTitle.trim() === "" || newArtist.trim() === "" || newCopies === "") {
      Alert.alert("Please fill all fields");
      return;
    }

    const newCD = {
      id: Date.now().toString(),
      title: newTitle,
      artist: newArtist,
      copies: Number(newCopies),
    };

    setCds((prev) => [...prev, newCD]);

    setNewTitle("");
    setNewArtist("");
    setNewCopies("");

    Alert.alert("New CD added");
  };

  const calculatePenalty = (dueDate: string) => {
    const today = new Date();
    const due = new Date(dueDate);

    if (today <= due) return 0;

    const diff = Math.ceil(
      (today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24),
    );

    return diff * PENALTY_PER_DAY;
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>CD Library Manager</Text>

      <View style={styles.stats}>
        <Text>Total Income: ₱{income}</Text>
        <Text>Total Borrowed: {totalBorrowed}</Text>
      </View>
      <Text style={styles.section}>Add New CD</Text>

      <TextInput
        placeholder="CD Title"
        value={newTitle}
        onChangeText={setNewTitle}
        style={styles.input}
      />

      <TextInput
        placeholder="Artist Name"
        value={newArtist}
        onChangeText={setNewArtist}
        style={styles.input}
      />

      <TextInput
        placeholder="Number of Copies"
        value={newCopies}
        onChangeText={setNewCopies}
        keyboardType="numeric"
        style={styles.input}
      />

      <TouchableOpacity style={styles.addButton} onPress={addNewCD}>
        <Text style={styles.buttonText}>+ Add CD</Text>
      </TouchableOpacity>
      <Text style={styles.section}>Available CDs</Text>

      {cds.map((cd) => (
        <TouchableOpacity
          key={cd.id}
          style={[styles.card, selectedCD === cd.id && styles.selectedCard]}
          onPress={() => setSelectedCD(cd.id)}
        >
          <Text style={styles.cdTitle}>{cd.title}</Text>
          <Text>{cd.artist}</Text>
          <Text>Available: {cd.copies}</Text>
        </TouchableOpacity>
      ))}

      <Text style={styles.section}>Borrow CD</Text>

      {selectedCD ? (
        <Text style={{ marginBottom: 10 }}>
          Selected CD: {cds.find((cd) => cd.id === selectedCD)?.title}
        </Text>
      ) : (
        <Text style={{ marginBottom: 10, color: "red" }}>No CD selected</Text>
      )}

      <TextInput
        placeholder="Borrower Name"
        value={borrower}
        onChangeText={setBorrower}
        style={styles.input}
      />

      <TouchableOpacity style={styles.borrowButton} onPress={borrowCD}>
        <Text style={styles.buttonText}>Borrow CD</Text>
      </TouchableOpacity>

      <Text style={styles.section}>Borrowed CDs</Text>

      {borrowed.map((item) => (
        <View key={item.id} style={styles.card}>
          <Text style={styles.cdTitle}>{item.title}</Text>

          <Text>Borrower: {item.borrower}</Text>
          <Text>Borrowed: {item.borrowDate}</Text>
          <Text>Due: {item.dueDate}</Text>
          <Text>Penalty: ₱{calculatePenalty(item.dueDate)}</Text>

          <TouchableOpacity
            style={styles.returnButton}
            onPress={() => returnCD(item)}
          >
            <Text style={styles.buttonText}>Return CD</Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: "#f5f6fa",
  },

  title: {
    fontSize: 26,
    fontWeight: "bold",
    marginBottom: 10,
    textAlign: "center",
  },

  section: {
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 20,
    marginBottom: 10,
  },

  card: {
    backgroundColor: "white",
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },

  selectedCard: {
    borderWidth: 2,
    borderColor: "#3498db",
  },

  cdTitle: {
    fontSize: 18,
    fontWeight: "bold",
  },

  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 10,
    borderRadius: 8,
    backgroundColor: "white",
  },

  borrowButton: {
    backgroundColor: "#2ecc71",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 10,
  },

  returnButton: {
    backgroundColor: "#e74c3c",
    padding: 10,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 10,
  },

  buttonText: {
    color: "white",
    fontWeight: "bold",
  },

  stats: {
    backgroundColor: "white",
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },

  addButton: {
    backgroundColor: "#3498db",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 10,
  },
});
