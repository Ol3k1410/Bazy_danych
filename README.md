# System Wypożyczalni Płyt Muzycznych — Backend API

Aplikacja serwerowa do zarządzania wypożyczalnią fizycznych nośników muzycznych (CD, winyle, kasety) polskich wykonawców. System obsługuje katalog wydań, ewidencję egzemplarzy w magazynie, transakcyjną rejestrację wypożyczeń i zwrotów wraz z naliczaniem kar oraz raportowanie zaległości.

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
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/NAZWA_BAZY?schema=public"
JWT_SECRET="twoj_tajny_klucz"
```

### 3. Migracje bazy danych i generowanie klienta Prisma
```bash
npx prisma migrate dev
npx prisma generate
```

### 4. Uruchomienie serwera
```bash
# Tryb deweloperski (watch mode)
npm run start:dev
```

Po uruchomieniu aplikacji dokumentacja interaktywna **Swagger UI** jest dostępna pod adresem:
`http://localhost:80/api` (lub odpowiedni port skonfigurowany w `.env`).

---

## Dokumentacja Endpointów API

### 1. Gatunki muzyczne (`GenreModule`)

| Metoda | Endpoint | Opis | Wymagana rola |
| :--- | :--- | :--- | :--- |
| `GET` | `/genres` | Pobranie listy wszystkich gatunków muzycznych | Publiczny |
| `GET` | `/genres/:id` | Pobranie szczegółów wybranego gatunku po ID | Publiczny |
| `POST` | `/genres` | Dodanie nowego gatunku (z obsługą błędu `409 Conflict` przy duplikacie) | `ADMIN` |
| `PATCH` | `/genres/:id` | Aktualizacja nazwy gatunku | `ADMIN` |
| `DELETE` | `/genres/:id` | Usunięcie gatunku z bazy | `ADMIN` |

### 2. Magazyn fizycznych nośników (`CopyModule`)

| Metoda | Endpoint | Opis | Wymagana rola |
| :--- | :--- | :--- | :--- |
| `GET` | `/copies` | Pobranie listy wszystkich egzemplarzy płyt w magazynie | Publiczny |
| `GET` | `/copies/barcode/:barcode` | Wyszukanie konkretnego egzemplarza po kodzie kreskowym (obsługa skanera) | `EMPLOYEE`, `ADMIN` |
| `GET` | `/copies/:id` | Pobranie szczegółów egzemplarza po ID | Publiczny |
| `POST` | `/copies` | Dodanie nowego fizycznego nośnika (`CD`, `VINYL`, `CASSETTE`) | `ADMIN` |
| `PATCH` | `/copies/:id` | Zmiana statusu (`AVAILABLE`, `RENTED`, `MAINTENANCE`) lub stanu zużycia (`MINT`, `GOOD`, `WORN`, `DAMAGED`) | `EMPLOYEE`, `ADMIN` |
| `DELETE` | `/copies/:id` | Usunięcie egzemplarza z magazynu | `ADMIN` |

### 3. Wypożyczenia, zwroty i raporty (`RentalModule`)

| Metoda | Endpoint | Opis | Wymagana rola |
| :--- | :--- | :--- | :--- |
| `POST` | `/rentals` | Rejestracja nowego wypożyczenia (atomowa transakcja `prisma.$transaction`: utworzenie `Rentals`, `Rental_Items` oraz zmiana statusu kopii na `RENTED`) | `EMPLOYEE`, `ADMIN` |
| `GET` | `/rentals` | Lista wszystkich zarejestrowanych wypożyczeń wraz z pozycjami | `EMPLOYEE`, `ADMIN` |
| `PATCH` | `/rentals/:id/return` | Rejestracja zwrotu nośnika (opcjonalny parametr `?copyId=...`), przywrócenie statusu `AVAILABLE` oraz wyliczenie kary (`dni_opóźnienia * 2.00 PLN`) | `EMPLOYEE`, `ADMIN` |
| `GET` | `/rentals/overdue` | Raport SQL: lista przetrzymanych wypożyczeń wraz z wyliczoną bieżącą karą | `EMPLOYEE`, `ADMIN` |
| `GET` | `/rentals/client-stats` | Raport SQL: podsumowanie aktywności klientów (`CLIENT`) — liczba wypożyczeń i suma naliczonych kar | `EMPLOYEE`, `ADMIN` |