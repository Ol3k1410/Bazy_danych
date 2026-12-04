# System Wypożyczalni Płyt Muzycznych — Backend API

Aplikacja serwerowa do zarządzania wypożyczalnią fizycznych nośników muzycznych (CD, winyle, kasety) polskich wykonawców. System obsługuje katalog wydań, ewidencję egzemplarzy w magazynie, autoryzację użytkowników (RBAC), transakcyjną rejestrację wypożyczeń i zwrotów wraz z naliczaniem kar oraz raportowanie zaległości i popularności artystów.

## Technologie
* **Backend:** Node.js, TypeScript, NestJS
* **Baza danych:** PostgreSQL 16
* **ORM:** Prisma ORM
* **Autoryzacja:** Passport.js (JWT, bcrypt), RBAC (`CLIENT`, `EMPLOYEE`, `ADMIN`)
* **Dokumentacja API:** Swagger UI (`@nestjs/swagger`)

---

## Instrukcja uruchomienia lokalnego

### 1. Instalacja zależności
```bash
npm install
```

### 2. Konfiguracja zmiennych środowiskowych
Utwórz plik `.env` w głównym katalogu projektu na podstawie pliku `.env.example` i uzupełnij dane połączenia z bazą PostgreSQL oraz klucz JWT:
```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/music_rental_db?schema=public"
JWT_SECRET="twoj_tajny_klucz"
JWT_EXPIRES_IN="7d"
PORT=3000
```

### 3. Migracje bazy danych, generowanie klienta Prisma i dane startowe (Seed)
```bash
npx prisma migrate dev
npx prisma generate
npx prisma db seed
```

### 4. Uruchomienie serwera
```bash
# Tryb deweloperski (watch mode)
npm run start:dev
```

Po uruchomieniu aplikacji dokumentacja interaktywna **Swagger UI** jest dostępna pod adresem:
`http://localhost:3000/api` (lub odpowiedni port skonfigurowany w `.env`).

---

## Konta testowe (zasilane przez `prisma/seed.ts`)

| Rola | E-mail | Hasło | Uprawnienia |
| :--- | :--- | :--- | :--- |
| `ADMIN` | `admin@wypozyczalnia.pl` | `Secret123!` | Pełny dostęp do zarządzania katalogiem, magazynem, użytkownikami i wypożyczeniami |
| `EMPLOYEE` | `pracownik@wypozyczalnia.pl` | `Secret123!` | Obsługa wypożyczeń i zwrotów, skanowanie kodów kreskowych, podgląd raportów |
| `CLIENT` | `klient@onet.pl` | `Secret123!` | Przeglądanie katalogu wydań, artystów, gatunków i dostępnych egzemplarzy |

---

## Dokumentacja Endpointów API

### 1. Uwierzytelnianie i profil (`AuthModule`)

| Metoda | Endpoint | Opis | Wymagana rola |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Rejestracja nowego klienta (`CLIENT`) i wygenerowanie tokenu JWT | Publiczny |
| `POST` | `/auth/login` | Logowanie użytkownika i pobranie tokenu `accessToken` | Publiczny |
| `GET` | `/auth/profile` | Pobranie danych profilu aktualnie zalogowanego użytkownika | Zalogowany (`JWT`) |

### 2. Zarządzanie użytkownikami (`UserModule`)

| Metoda | Endpoint | Opis | Wymagana rola |
| :--- | :--- | :--- | :--- |
| `POST` | `/users` | Utworzenie konta użytkownika z dowolną rolą (`CLIENT`, `EMPLOYEE`, `ADMIN`) | `ADMIN` |
| `GET` | `/users` | Pobranie listy wszystkich zarejestrowanych użytkowników | `ADMIN` |
| `GET` | `/users/:id` | Pobranie szczegółów użytkownika po ID | `ADMIN` |
| `PATCH` | `/users/:id` | Aktualizacja danych użytkownika, zmiana roli lub blokada konta (`isActive`) | `ADMIN` |
| `DELETE` | `/users/:id` | Usunięcie użytkownika z bazy (zablokowane, jeśli posiada historię wypożyczeń) | `ADMIN` |

### 3. Wykonawcy / Artyści (`ArtistModule`)

| Metoda | Endpoint | Opis | Wymagana rola |
| :--- | :--- | :--- | :--- |
| `GET` | `/artists` | Pobranie listy wszystkich artystów (opcjonalne wyszukiwanie `?search=...`) | Publiczny |
| `GET` | `/artists/:id` | Pobranie szczegółów artysty wraz z powiązanymi wydaniami | Publiczny |
| `POST` | `/artists` | Dodanie nowego wykonawcy lub zespołu muzycznego | `ADMIN` |
| `PATCH` | `/artists/:id` | Aktualizacja danych lub biografii artysty | `ADMIN` |
| `DELETE` | `/artists/:id` | Usunięcie artysty z bazy | `ADMIN` |

### 4. Katalog wydań muzycznych i utworów (`ReleaseModule`)

| Metoda | Endpoint | Opis | Wymagana rola |
| :--- | :--- | :--- | :--- |
| `GET` | `/releases` | Przeglądanie katalogu wydań z filtrowaniem (`?search=`, `?genreId=`, `?artistId=`, `?format=`) | Publiczny |
| `GET` | `/releases/:id` | Szczegóły wydania wraz z artystami, gatunkami, listą utworów (`Tracks`) i kopiami | Publiczny |
| `POST` | `/releases` | Dodanie nowego wydania wraz z relacjami N:M (`Release_Artists`, `Release_Genres`) i tracklistą | `ADMIN` |
| `PATCH` | `/releases/:id` | Aktualizacja podstawowych informacji o wydaniu | `ADMIN` |
| `DELETE` | `/releases/:id` | Usunięcie wydania z katalogu | `ADMIN` |
| `GET` | `/releases/reports/top-artists` | Raport SQL (`GROUP BY` + `HAVING`): najpopularniejsi wykonawcy wg liczby wypożyczeń (`?minRentals=`) | Publiczny |

### 5. Gatunki muzyczne (`GenreModule`)

| Metoda | Endpoint | Opis | Wymagana rola |
| :--- | :--- | :--- | :--- |
| `GET` | `/genres` | Pobranie listy wszystkich gatunków muzycznych | Publiczny |
| `GET` | `/genres/:id` | Pobranie szczegółów wybranego gatunku po ID | Publiczny |
| `POST` | `/genres` | Dodanie nowego gatunku (z obsługą błędu `409 Conflict` przy duplikacie) | `ADMIN` |
| `PATCH` | `/genres/:id` | Aktualizacja nazwy gatunku | `ADMIN` |
| `DELETE` | `/genres/:id` | Usunięcie gatunku z bazy | `ADMIN` |

### 6. Magazyn fizycznych nośników (`CopyModule`)

| Metoda | Endpoint | Opis | Wymagana rola |
| :--- | :--- | :--- | :--- |
| `GET` | `/copies` | Pobranie listy wszystkich egzemplarzy płyt w magazynie | Publiczny |
| `GET` | `/copies/barcode/:barcode` | Wyszukanie konkretnego egzemplarza po kodzie kreskowym (obsługa skanera) | `EMPLOYEE`, `ADMIN` |
| `GET` | `/copies/:id` | Pobranie szczegółów egzemplarza po ID | Publiczny |
| `POST` | `/copies` | Dodanie nowego fizycznego nośnika (`CD`, `VINYL`, `CASSETTE`) | `ADMIN` |
| `PATCH` | `/copies/:id` | Zmiana statusu (`AVAILABLE`, `RENTED`, `MAINTENANCE`) lub stanu zużycia (`MINT`, `GOOD`, `WORN`, `DAMAGED`) | `EMPLOYEE`, `ADMIN` |
| `DELETE` | `/copies/:id` | Usunięcie egzemplarza z magazynu | `ADMIN` |

### 7. Wypożyczenia, zwroty i raporty (`RentalModule`)

| Metoda | Endpoint | Opis | Wymagana rola |
| :--- | :--- | :--- | :--- |
| `POST` | `/rentals` | Rejestracja nowego wypożyczenia (atomowa transakcja `prisma.$transaction`: utworzenie `Rentals`, `Rental_Items` oraz zmiana statusu kopii na `RENTED`) | `EMPLOYEE`, `ADMIN` |
| `GET` | `/rentals` | Lista wszystkich zarejestrowanych wypożyczeń wraz z pozycjami | `EMPLOYEE`, `ADMIN` |
| `PATCH` | `/rentals/:id/return` | Rejestracja zwrotu nośnika (opcjonalny parametr `?copyId=...`), przywrócenie statusu `AVAILABLE` oraz wyliczenie kary (`dni_opóźnienia * 2.00 PLN`) | `EMPLOYEE`, `ADMIN` |
| `GET` | `/rentals/overdue` | Raport SQL: lista przetrzymanych wypożyczeń wraz z wyliczoną bieżącą karą | `EMPLOYEE`, `ADMIN` |
| `GET` | `/rentals/client-stats` | Raport SQL: podsumowanie aktywności klientów (`CLIENT`) — liczba wypożyczeń i suma naliczonych kar | `EMPLOYEE`, `ADMIN` |