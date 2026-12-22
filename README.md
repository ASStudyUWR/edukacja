# QuantumLab — interaktywne laboratorium mechaniki kwantowej

Pięć modułów dydaktycznych:

- harmoniki sferyczne w bazie zespolonej i rzeczywistej, unormowane superpozycje, powierzchnia 3D i mapa kątowa;
- ewolucja pakietu Gaussa na barierach metodą Cranka–Nicolsona, bilans prawdopodobieństwa i dodatkowe stacjonarne widmo transmisji;
- nieskończona studnia potencjału z dokładną ewolucją superpozycji;
- spin elektronu: precesja Larmora na sferze Blocha i idealny pomiar projekcyjny;
- dyfrakcja na dwóch szczelinach w przybliżeniu Fraunhofera i losowanie zdarzeń detekcji.

## Uruchomienie lokalne

Rozpakuj archiwum i otwórz plik `index.html`. Wszystkie pliki muszą znajdować się w tym samym katalogu. Kod działa w nowoczesnej przeglądarce z obsługą Canvas 2D i JavaScript; nie wymaga serwera, kluczy API ani bibliotek zewnętrznych. Łącza do literatury wymagają połączenia z internetem.

## Pliki

- `index.html` — widoki, opisy matematyczne, nawigacja.
- `style.css` — responsywny interfejs.
- `physics.js` — modele matematyczne.
- `app.js` — sterowanie, animacja, wykresy i wizualizacja stanów.

## Publikacja przez GitHub Pages

Umieść pliki w katalogu głównym publicznego repozytorium `edukacja`. W ustawieniach Pages wybierz publikację z gałęzi `main`, katalog `/ (root)`. Po uruchomieniu strony sprawdź każdy moduł. W forku repozytorium przedmiotu zapisz adres działającej strony i repozytorium w pliku `06_sol_www/05_sol/LINK_5.md`.

## Literatura

- NIST DLMF: [Spherical and Spheroidal Harmonics](https://dlmf.nist.gov/14.30).
- MIT OpenCourseWare: [Quantum Physics I — Lecture Notes](https://ocw.mit.edu/courses/8-04-quantum-physics-i-spring-2016/pages/lecture-notes/).
- NIST CODATA 2022: [electron gyromagnetic ratio](https://physics.nist.gov/cgi-bin/cuu/Value?gammae).
- OpenStax: [University Physics, Double-Slit Diffraction](https://openstax.org/books/university-physics-volume-3/pages/4-3-double-slit-diffraction).

Każdy moduł zawiera własne założenia fizyczne oraz opis ograniczeń modelu. Wyniki obliczeń mają charakter edukacyjny, a nie eksperymentalny.
