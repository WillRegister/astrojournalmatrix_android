import julian from "astronomia/julian";
import solar from "astronomia/solar";
import moonposition from "astronomia/moonposition";
import nutation from "astronomia/nutation";
import coord from "astronomia/coord";
import planetposition from "astronomia/planetposition";
import data from "astronomia/data";
import elliptic from "astronomia/elliptic";
import pluto from "astronomia/pluto";

const earth = new planetposition.Planet(data.vsop87Bearth);
const mercury = new planetposition.Planet(data.vsop87Bmercury);
const venus = new planetposition.Planet(data.vsop87Bvenus);
const mars = new planetposition.Planet(data.vsop87Bmars);
const jupiter = new planetposition.Planet(data.vsop87Bjupiter);
const saturn = new planetposition.Planet(data.vsop87Bsaturn);
const uranus = new planetposition.Planet(data.vsop87Buranus);
const neptune = new planetposition.Planet(data.vsop87Bneptune);

const planetMap = { mercury, venus, mars, jupiter, saturn, uranus, neptune };
const astroCache = new Map();

export function getAstroSnapshot(timestamp) {
  const iso = new Date(timestamp).toISOString();
  const cached = astroCache.get(iso);
  if (cached) return cached;

  const jde = new julian.Calendar(new Date(iso)).toJDE();
  const [dPsi, dEps] = nutation.nutation(jde);
  const eps = nutation.meanObliquity(jde) + dEps;
  const sun = solar.apparentVSOP87(earth, jde);
  const moon = moonposition.position(jde);

  const snapshot = {
    id: `astro-${iso}`,
    timestamp: iso,
    sun: round2(normalizeDeg(radToDeg(sun.lon))),
    moon: round2(normalizeDeg(radToDeg(moon.lon + dPsi))),
    moonDistanceKm: round2(moon.range),
  };

  Object.entries(planetMap).forEach(([name, planet]) => {
    const eq = elliptic.position(planet, earth, jde);
    const ecl = new coord.Equatorial(eq.ra, eq.dec).toEcliptic(eps);
    snapshot[name] = round2(normalizeDeg(radToDeg(ecl.lon)));
  });

  const plutoEq = pluto.astrometric(jde, earth);
  const plutoEcl = new coord.Equatorial(plutoEq.ra, plutoEq.dec).toEcliptic(eps);
  snapshot.pluto = round2(normalizeDeg(radToDeg(plutoEcl.lon)));

  astroCache.set(iso, snapshot);
  return snapshot;
}

function normalizeDeg(value) {
  return ((value % 360) + 360) % 360;
}

function radToDeg(value) {
  return (value * 180) / Math.PI;
}

function round2(value) {
  return Math.round(value * 100) / 100;
}
