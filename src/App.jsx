
import React, { useEffect, useMemo, useRef, useState } from "react";
import Globe from "react-globe.gl";
import { motion, AnimatePresence } from "framer-motion";
import { Globe2, MapPin, Landmark, Coins, Languages, Info, ArrowLeft, Sparkles } from "lucide-react";

const NATIONAL_ANIMALS = {
  IND: "Bengal tiger",
  USA: "Bald eagle",
  CAN: "Beaver",
  AUS: "Red kangaroo",
  BRA: "Jaguar",
  CHN: "Giant panda",
  JPN: "Green pheasant",
  RUS: "Brown bear",
  FRA: "Gallic rooster",
  DEU: "Black eagle",
  ITA: "Italian wolf",
  ESP: "Bull",
  MEX: "Golden eagle",
  ZAF: "Springbok",
  EGY: "Steppe eagle",
  GBR: "Lion (symbolic)",
};

const POPULAR_FOOD = {
  IND: ["Masala dosa", "Biryani"],
  USA: ["Burgers", "Mac & Cheese"],
  CAN: ["Poutine", "Maple syrup"],
  AUS: ["Meat pie", "Lamington"],
  BRA: ["Feijoada", "Pão de queijo"],
  CHN: ["Dumplings", "Peking duck"],
  JPN: ["Sushi", "Ramen"],
  RUS: ["Borscht", "Pelmeni"],
  FRA: ["Baguette", "Crêpes"],
  DEU: ["Bratwurst", "Pretzel"],
  ITA: ["Pizza", "Gelato"],
  ESP: ["Paella", "Churros"],
  MEX: ["Tacos", "Mole"],
  ZAF: ["Biltong", "Bunny chow"],
  EGY: ["Koshari", "Falafel"],
  GBR: ["Fish & chips", "Scones"],
};

const UNIQUE_THINGS = {
  IND: ["Taj Mahal", "Largest spice producer"],
  USA: ["Grand Canyon", "50 states"],
  CAN: ["Niagara Falls", "Hockey love!"],
  AUS: ["Great Barrier Reef", "Unique marsupials"],
  BRA: ["Amazon Rainforest", "Carnival"],
  CHN: ["Great Wall", "Most populous nation"],
  JPN: ["Mount Fuji", "Bullet trains"],
  RUS: ["Lake Baikal", "Trans-Siberian Railway"],
  FRA: ["Eiffel Tower", "Louvre Museum"],
  DEU: ["Autobahn", "Brandenburg Gate"],
  ITA: ["Colosseum", "Vespa scooters"],
  ESP: ["Sagrada Família", "La Tomatina"],
  MEX: ["Chichen Itza", "Day of the Dead"],
  ZAF: ["Kruger Park", "Table Mountain"],
  EGY: ["Pyramids of Giza", "Nile River"],
  GBR: ["Big Ben", "Royal traditions"],
};

function formatPop(n) {
  if (!n && n !== 0) return "-";
  if (n >= 1_000_000_000) return (n / 1_000_000_000).toFixed(1) + "B";
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "k";
  return String(n);
}

export default function App() {
  const globeRef = useRef();
  const [countries, setCountries] = useState([]);
  const [hoverD, setHoverD] = useState(null);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [factsBatch, setFactsBatch] = useState(1);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(
          "https://raw.githubusercontent.com/vasturiano/three-globe/master/example/country-polygons/ne_110m_admin_0_countries.geojson"
        );
        const data = await res.json();
        setCountries(data.features || []);
      } catch (e) {
        console.error("Failed to load country polygons", e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const fetchCountryDetails = async (iso3) => {
    if (!iso3 || iso3 === "-99") return null;
    try {
      const resp = await fetch(
        `https://restcountries.com/v3.1/alpha/${iso3}?fields=name,capital,region,subregion,currencies,languages,flags,population,area,timezones,car,idd,cca3,latlng,landlocked,tld`
      );
      const data = await resp.json();
      return Array.isArray(data) ? data[0] : data;
    } catch (e) {
      console.error("REST Countries error", e);
      return null;
    }
  };

  const buildFunFacts = (rc, feature) => {
    if (!rc) return [];
    const facts = [];

    const nameCommon = rc?.name?.common;
    const capital = rc?.capital?.[0];
    const region = rc?.region;
    const subregion = rc?.subregion;
    const currencies = rc?.currencies || {};
    const currencyList = Object.values(currencies).map((c) => `${c.name} (${c.symbol || ""})`).join(", ");
    const langList = rc?.languages ? Object.values(rc.languages).join(", ") : "-";

    const cca3 = rc?.cca3;
    const animal = NATIONAL_ANIMALS[cca3];
    const foods = POPULAR_FOOD[cca3];
    const uniques = UNIQUE_THINGS[cca3];

    facts.push(`${nameCommon} is in ${region}${subregion ? `, ${subregion}` : ""}.`);
    if (capital) facts.push(`Its capital city is ${capital}.`);
    if (currencyList) facts.push(`Currency: ${currencyList}.`);
    if (langList && langList !== "-") facts.push(`Languages: ${langList}.`);
    facts.push(`Population is about ${formatPop(rc?.population)} people.`);

    const more = [];
    if (animal) more.push(`National animal: ${animal}.`);
    if (foods) more.push(`Famous food: ${foods.join(" & ")}.`);
    if (uniques) more.push(`Famous for: ${uniques.join("; ")}.`);
    if (rc?.timezones?.length) more.push(`Timezones: ${rc.timezones.length}.`);
    if (rc?.car?.side) more.push(`People drive on the ${rc.car.side} side.`);
    if (rc?.landlocked !== undefined) more.push(rc.landlocked ? "It is landlocked (no sea coast)." : "It has a sea coast.");
    if (rc?.tld?.length) more.push(`Top-level domain: ${rc.tld.join(", ")}.`);
    if (rc?.area) more.push(`Area: ${formatPop(Math.round(rc.area))} km².`);

    return { core: facts.slice(0, 5), extra: more };
  };

  const handleCountrySelect = async (feature) => {
    if (!feature) return;
    setFactsBatch(1);
    const iso3 = feature?.properties?.ISO_A3;
    const details = await fetchCountryDetails(iso3);
    setSelected({ feature, details, facts: buildFunFacts(details, feature) });

    const center = details?.latlng || null;
    if (center && globeRef.current) {
      globeRef.current.pointOfView({ lat: center[0], lng: center[1], altitude: 1.8 }, 1500);
    }
  };

  const coreFacts = selected?.facts?.core || [];
  const extraFacts = selected?.facts?.extra || [];
  const visibleFacts = React.useMemo(() => {
    const max = 5 * factsBatch;
    return [...coreFacts, ...extraFacts].slice(0, max);
  }, [coreFacts, extraFacts, factsBatch]);

  return (
    <div className="w-full h-screen bg-sky-950 text-slate-50 relative overflow-hidden">
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-2 rounded-2xl bg-white/10 backdrop-blur border border-white/20 shadow-lg">
        <Globe2 className="w-5 h-5" />
        <p className="text-sm md:text-base font-medium">
          <span className="hidden sm:inline">Kids Globe Explorer:</span> Tap any country to learn fun facts!
        </p>
      </div>

      <div className="absolute inset-0">
        <Globe
          ref={globeRef}
          polygonsData={countries}
          polygonAltitude={(d) => (d === hoverD ? 0.06 : 0.01)}
          polygonCapColor={(d) => (d === hoverD ? "rgba(255, 200, 100, 0.9)" : "rgba(56,189,248,0.35)")}
          polygonSideColor={() => "rgba(0,0,0,0.15)"}
          polygonStrokeColor={() => "rgba(255,255,255,0.25)"}
          onPolygonHover={setHoverD}
          onPolygonClick={handleCountrySelect}
          globeImageUrl="https://unpkg.com/three-globe/example/img/earth-dark.jpg"
          bumpImageUrl="https://unpkg.com/three-globe/example/img/earth-topology.png"
          backgroundColor="rgba(2,6,23,1)"
          showGraticules
        />
      </div>

      {!selected && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 max-w-[90vw] sm:max-w-lg bg-white text-slate-900 rounded-2xl shadow-xl p-4 sm:p-5 border border-slate-200"
        >
          <div className="flex items-center gap-2 font-semibold text-slate-800"><Sparkles className="w-5 h-5"/> Quick tip</div>
          <p className="mt-2 text-sm leading-relaxed">
            Spin the globe and click any country. You'll see its flag, capital, currency, and 5 kid‑friendly fun facts. Tap "More fun facts" to keep learning!
          </p>
        </motion.div>
      )}

      <AnimatePresence>
        {selected && (
          <motion.div
            key="panel"
            initial={{ x: 500, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 500, opacity: 0 }}
            transition={{ type: "spring", stiffness: 110, damping: 18 }}
            className="absolute right-4 top-4 bottom-4 z-30 w-[90vw] sm:w-[420px] bg-white text-slate-900 rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
          >
            <div className="p-4 sm:p-5 border-b border-slate-200 bg-gradient-to-r from-sky-50 to-indigo-50">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src={selected?.details?.flags?.png || selected?.details?.flags?.svg}
                    alt="flag"
                    className="w-8 h-6 rounded object-cover border border-slate-300"
                  />
                  <div>
                    <div className="text-lg font-bold">
                      {selected?.details?.name?.common || selected?.feature?.properties?.NAME}
                    </div>
                    <div className="text-xs text-slate-600">
                      {selected?.details?.region} {selected?.details?.subregion ? `• ${selected.details.subregion}` : ""}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setSelected(null)}
                  className="inline-flex items-center gap-2 text-sm px-3 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
              </div>
            </div>

            <div className="p-4 grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-slate-200 p-3">
                <div className="text-[10px] uppercase text-slate-500">Capital</div>
                <div className="text-sm font-semibold mt-1 flex items-center gap-1"><Landmark className="w-4 h-4"/>{selected?.details?.capital?.[0] || "—"}</div>
              </div>
              <div className="rounded-2xl border border-slate-200 p-3">
                <div className="text-[10px] uppercase text-slate-500">Currency</div>
                <div className="text-sm font-semibold mt-1 flex items-center gap-1"><Coins className="w-4 h-4"/>
                  {selected?.details?.currencies ?
                    Object.values(selected.details.currencies).map(c => c.symbol || c.name).slice(0,2).join(" ") : "—"}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 p-3">
                <div className="text-[10px] uppercase text-slate-500">Languages</div>
                <div className="text-xs font-semibold mt-1 flex items-center gap-1"><Languages className="w-4 h-4"/>
                  {selected?.details?.languages ? Object.values(selected.details.languages).slice(0,2).join(", ") : "—"}
                </div>
              </div>
            </div>

            <div className="px-4 pb-4 overflow-y-auto">
              <div className="flex items-center gap-2 text-slate-700 font-semibold mb-2"><Info className="w-4 h-4"/> Fun facts</div>
              <ul className="space-y-2">
                {visibleFacts.map((f, i) => (
                  <li key={i} className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm leading-relaxed">
                    {f}
                  </li>
                ))}
              </ul>

              {visibleFacts.length < (coreFacts.length + extraFacts.length) && (
                <div className="mt-3">
                  <button
                    onClick={() => setFactsBatch((b) => b + 1)}
                    className="w-full inline-flex items-center justify-center gap-2 text-sm px-4 py-2 rounded-xl bg-sky-600 text-white hover:bg-sky-700"
                  >
                    Show 5 more fun facts
                  </button>
                </div>
              )}

              <div className="mt-3">
                <button
                  onClick={() => {
                    if (!countries?.length) return;
                    const pool = countries.filter(f => f.properties?.ISO_A3 && f.properties.ISO_A3 !== "-99");
                    const rand = pool[Math.floor(Math.random() * pool.length)];
                    handleCountrySelect(rand);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 text-sm px-4 py-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700"
                >
                  Surprise me <Sparkles className="w-4 h-4"/>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="absolute left-4 bottom-4 z-20 text-xs text-white/70">
        Built for kids • Data from REST Countries • Country shapes © Natural Earth
      </div>

      {loading && (
        <div className="absolute inset-0 grid place-items-center text-white/80 text-sm">Loading globe…</div>
      )}
    </div>
  );
}
