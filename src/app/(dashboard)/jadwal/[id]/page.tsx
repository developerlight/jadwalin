"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ChevronLeft, ChevronRight, Download, Lock, LockOpen, Scissors, Undo2, X } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Gagal, Halaman, Kosong, Memuat, pesanError } from "@/components/app/Halaman";
import { Konfirmasi, type PermintaanKonfirmasi } from "@/components/app/Konfirmasi";
import { Pilih } from "@/components/app/Pilih";
import { LABEL_PRIORITAS, LencanaPrioritas } from "@/components/app/Prioritas";
import { Status } from "@/components/app/Status";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePermission } from "@/hooks/use-permission";
import axios from "@/lib/axios";
import {
  Konteks,
  Papan,
  labelPosisi,
  type Alasan,
  type Bentrok,
  type Blok,
  type HasilSkenario,
  type Masalah,
  type Prioritas,
  type Ringkasan,
  type Skenario,
} from "@/lib/engine";
import { cn } from "@/lib/utils";
import { grupTingkat, urutTingkat, type Sudut } from "./_components/bersama";
import { DialogSkenario } from "./_components/DialogSkenario";
import { DialogUnduh } from "./_components/DialogUnduh";
import { KisiMingguan } from "./_components/KisiMingguan";
import { KisiSekolah, TANPA_SARING } from "./_components/KisiSekolah";
import { useHariIni, useLayarLebar } from "./_components/use-layar";

export interface Rincian {
  jadwal: { id: number; nama: string; status: "DRAFT" | "FINAL" | "ARSIP"; tahunAjaran: string; semester: string; versi: number };
  masalah: Masalah;
  bloks: Blok[];
  ringkasan: Ringkasan;
  bentrok: Bentrok[];
  selisih: string[];
  target: string[];
  belum: (Alasan & { blokId: number })[];
  riwayat: { id: number; deskripsi: string; oleh: string; createdAt: string }[];
}

export default function HalamanRincian() {
  const { id } = useParams<{ id: string }>();
  const q = useQuery({
    queryKey: ["jadwal", Number(id)],
    queryFn: async () => (await axios.get(`/api/jadwal/${id}`)).data as Rincian,
    staleTime: 0,
  });
  return (
    <Halaman izin="jadwal" judul={q.data?.jadwal.nama ?? "Jadwal"} keterangan={q.data && `Tahun ajaran ${q.data.jadwal.tahunAjaran || "-"}, semester ${q.data.jadwal.semester}`}>
      {q.isPending ? <Memuat teks="Memuat jadwal..." /> : q.isError ? <Gagal error={q.error} ulangi={q.refetch} /> : <Isi data={q.data} />}
    </Halaman>
  );
}

function Isi({ data }: { data: Rincian }) {
  const { jadwal, masalah, bloks, ringkasan: r } = data;
  const qc = useQueryClient();
  const kelola = usePermission().hasPermission("jadwal.kelola");
  const draf = kelola && jadwal.status === "DRAFT";
  const [tab, setTab] = useState<Sudut | "sekolah">("kelas");
  const [pilihan, setPilihan] = useState<Record<Sudut, number | null>>({ kelas: null, guru: null, lab: null });
  const [dipilih, setDipilih] = useState<number | null>(null);
  const [proses, setProses] = useState(false);
  const [unduh, setUnduh] = useState(false);
  const [konfirmasi, setKonfirmasi] = useState<PermintaanKonfirmasi | null>(null);
  const [rekomendasi, setRekomendasi] = useState<{ tujuan: string; hasil: HasilSkenario | null } | null>(null);
  const [hariPilihan, setHariPilihan] = useState<number | null>(null);
  const hariIni = useHariIni();
  const [saringSekolah, setSaringSekolah] = useState(TANPA_SARING);
  const lebar = useLayarLebar();
  const bagianJadwal = useRef<HTMLElement>(null);
  const hariAktif = (masalah.hari.find((h) => h.hari === hariPilihan) ?? masalah.hari.find((h) => h.hari === hariIni) ?? masalah.hari[0])?.hari ?? 0;

  const papan = useMemo(() => new Papan(new Konteks(masalah), bloks), [masalah, bloks]);
  const blok = bloks.find((b) => b.id === dipilih) ?? null;
  const nama = useCallback(
    (b: Blok) => ({
      mapel: masalah.mapel.find((m) => m.id === b.mapelId)?.nama ?? "",
      kelas: masalah.kelas.find((k) => k.id === b.kelasId)?.nama ?? "",
      guru: masalah.guru.find((g) => g.id === b.guruId)?.nama ?? "",
      lab: masalah.lab.find((l) => l.id === b.labId)?.nama ?? null,
    }),
    [masalah],
  );

  useEffect(() => {
    if (dipilih === null) return;
    const f = (e: KeyboardEvent) => e.key === "Escape" && !rekomendasi && setDipilih(null);
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [dipilih, rekomendasi]);

  const segarkan = () => qc.invalidateQueries({ queryKey: ["jadwal"] });
  const ubah = async (aksi: object, pesan: string, bisaUrung = true) => {
    setProses(true);
    try {
      await axios.post(`/api/jadwal/${jadwal.id}/ubah`, { versi: jadwal.versi, ...aksi });
      setDipilih(null);
      await segarkan();
      toast.success(pesan, bisaUrung ? { description: "Tekan Urungkan bila keliru." } : undefined);
      return true;
    } catch (e) {
      toast.error(pesanError(e));
      await segarkan();
      return false;
    } finally {
      setProses(false);
    }
  };

  const pindah = async (b: Blok, hari: number, mulai: number, terisi: boolean) => {
    const n = nama(b);
    const tujuan = labelPosisi(hari, mulai, b.durasi);
    if (terisi) setRekomendasi({ tujuan, hasil: null });
    setProses(true);
    try {
      const { data: h } = await axios.post<HasilSkenario>(`/api/jadwal/${jadwal.id}/skenario`, { blokId: b.id, hari, mulai, versi: jadwal.versi });
      if (h.langsung) {
        setRekomendasi(null);
        await ubah(
          { aksi: "TERAPKAN", bloks: h.langsung, deskripsi: `Memindahkan ${n.mapel} ${n.kelas} ke ${tujuan}` },
          `${n.mapel} ${n.kelas} dipindah ke ${tujuan}`,
        );
      } else setRekomendasi({ tujuan, hasil: h });
    } catch (e) {
      setRekomendasi(null);
      toast.error(pesanError(e));
      segarkan();
    } finally {
      setProses(false);
    }
  };

  const terapkan = async (s: Skenario) => {
    const n = nama(blok!);
    const ok = await ubah(
      { aksi: "TERAPKAN", bloks: s.bloks, deskripsi: `Memindahkan ${n.mapel} ${n.kelas} ke ${rekomendasi!.tujuan}, ${s.perubahan.length} jadwal berubah` },
      `Jadwal diperbarui, ${s.perubahan.length} jadwal berubah`,
    );
    if (ok) setRekomendasi(null);
  };

  const jpBelum = r.jpTotal - r.jpTerjadwal;
  const siapFinal = jpBelum === 0 && data.bentrok.length === 0 && data.selisih.length === 0 && data.target.length === 0;
  const sumber = tab === "sekolah" ? [] : tab === "kelas" ? urutTingkat(masalah.kelas) : masalah[tab];
  const daftar = tab === "sekolah" ? [] : sumber.filter((x) => jadwal.status === "DRAFT" || bloks.some((b) => b[KUNCI[tab]] === x.id));
  const aktif = tab === "sekolah" ? null : (daftar.find((x) => x.id === pilihan[tab]) ?? daftar[0]);
  const geser = (n: number) => {
    if (tab === "sekolah" || !aktif) return;
    const i = daftar.indexOf(aktif as any);
    setPilihan((p) => ({ ...p, [tab]: daftar[(i + n + daftar.length) % daftar.length].id }));
  };
  const lihat = (t: Sudut, id: number) => {
    setTab(t);
    setPilihan((p) => ({ ...p, [t]: id }));
  };

  return (
    <>
      <dl className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Angka label="JP terjadwal" nilai={`${r.jpTerjadwal} dari ${r.jpTotal}`} />
        {r.prioritasTotal > 0 && <Angka label="Blok prioritas utuh" nilai={`${r.prioritasUtuh} dari ${r.prioritasTotal}`} />}
        {jadwal.status === "DRAFT" && <Angka label="Bentrok" nilai={data.bentrok.length} perhatian={data.bentrok.length > 0} />}
        <Angka label="JP belum terjadwal" nilai={jpBelum} perhatian={jpBelum > 0} />
      </dl>

      <div className="flex flex-wrap items-center gap-2 *:data-[slot=button]:flex-1 sm:*:data-[slot=button]:flex-none">
        <p className="mr-auto flex basis-full items-center gap-2 text-sm sm:basis-auto">
          Status <Status nilai={jadwal.status} />
        </p>
        {draf && data.riwayat.length > 0 && (
          <Button variant="outline" disabled={proses} onClick={() => ubah({ aksi: "URUNGKAN" }, `Diurungkan: ${data.riwayat[0].deskripsi}`, false)} title={data.riwayat[0].deskripsi}>
            <Undo2 /> Urungkan
          </Button>
        )}
        <Button variant="outline" onClick={() => setUnduh(true)}>
          <Download /> Unduh
        </Button>
        {draf && (
          <Button
            disabled={!siapFinal || proses}
            onClick={() =>
              setKonfirmasi({
                judul: "Finalkan jadwal ini?",
                isi: "Guru bisa langsung melihatnya. Jadwal final sebelumnya menjadi arsip.",
                tombol: "Finalkan jadwal",
                jalankan: async () => {
                  await axios.patch(`/api/jadwal/${jadwal.id}`, { status: "FINAL", versi: jadwal.versi });
                  toast.success("Jadwal sudah final");
                  await segarkan();
                },
              })
            }
          >
            Finalkan
          </Button>
        )}
        {kelola && jadwal.status !== "DRAFT" && (
          <Button
            variant="outline"
            onClick={() =>
              setKonfirmasi({
                judul: "Kembalikan ke draf?",
                isi: "Jadwal bisa diubah lagi, tetapi guru tidak bisa melihatnya sampai difinalkan kembali.",
                tombol: "Kembalikan ke draf",
                jalankan: async () => {
                  await axios.patch(`/api/jadwal/${jadwal.id}`, { status: "DRAFT" });
                  await segarkan();
                },
              })
            }
          >
            Kembalikan ke draf
          </Button>
        )}
      </div>

      {draf && data.selisih.length > 0 && (
        <Peringatan
          judul="Isi jadwal berbeda dengan penugasan terbaru"
          isi={data.selisih}
          aksi={
            <Button variant="outline" disabled={proses} onClick={() => ubah({ aksi: "SELARASKAN" }, "Jadwal disesuaikan dengan penugasan")}>
              Sesuaikan jadwal
            </Button>
          }
        />
      )}
      {draf && data.bentrok.length > 0 && (
        <Peringatan
          judul={`${data.bentrok.length} bentrok ditemukan karena data sekolah berubah`}
          isi={data.bentrok.map((b) => b.pesan)}
          aksi={
            data.selisih.length === 0 && (
              <Button variant="outline" disabled={proses} onClick={() => ubah({ aksi: "SELARASKAN" }, "Jadwal yang bentrok dipindah ke daftar belum terjadwal")}>
                Lepas jadwal yang bentrok
              </Button>
            )
          }
        />
      )}

      {draf && data.target.length > 0 && (
        <Peringatan
          judul={`JP ${data.target.length} guru belum sesuai target, jadwal belum bisa difinalkan`}
          isi={data.target}
          aksi={
            <Button asChild variant="outline">
              <Link href="/penugasan">Perbaiki penugasan</Link>
            </Button>
          }
        />
      )}

      {draf && data.belum.length > 0 && (
        <section className="space-y-3 rounded-lg border border-kapur-garis bg-card p-4">
          <div>
            <h2 className="font-semibold">Belum terjadwal: {jpBelum} JP</h2>
            <p className="text-sm text-muted-foreground">Pilih salah satu, lalu klik kotak tujuan di tabel.</p>
          </div>
          <ul className="grid max-h-80 gap-2 overflow-y-auto md:grid-cols-2">
            {data.belum.map((x) => {
              const b = bloks.find((y) => y.id === x.blokId)!;
              const n = nama(b);
              return (
                <li key={x.blokId}>
                  <button
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", String(b.id));
                      setTimeout(() => {
                        lihat("kelas", b.kelasId);
                        setDipilih(b.id);
                      });
                    }}
                    aria-pressed={dipilih === b.id}
                    onClick={() => {
                      lihat("kelas", b.kelasId);
                      setDipilih(b.id);
                      // Di ponsel jadwalnya ada jauh di bawah daftar ini.
                      if (!lebar) requestAnimationFrame(() => bagianJadwal.current?.scrollIntoView({ block: "start" }));
                    }}
                    className={cn("h-full w-full rounded-md border p-3 text-left text-sm hover:bg-accent", dipilih === b.id && "border-primary bg-accent")}
                  >
                    <span className={cn("font-semibold", dipilih === b.id && "text-primary")}>
                      {n.mapel} {n.kelas}, {b.durasi} JP
                    </span>
                    <span className="block text-muted-foreground">{n.guru}</span>
                    <span className="mt-1 block">{x.sebab}</span>
                    <span className="block">Saran: {x.saran}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section ref={bagianJadwal} className="space-y-3 rounded-lg border bg-card p-3 md:p-4">
        <h2 className="sr-only">Tabel jadwal</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)} className="w-full sm:w-auto">
            <TabsList className="w-full sm:w-fit">
              <TabsTrigger value="kelas">Kelas</TabsTrigger>
              <TabsTrigger value="guru">Guru</TabsTrigger>
              {masalah.lab.length > 0 && <TabsTrigger value="lab">Lab</TabsTrigger>}
              <TabsTrigger value="sekolah">Satu sekolah</TabsTrigger>
            </TabsList>
          </Tabs>
          {tab !== "sekolah" && aktif && (
            <div className="flex w-full min-w-0 items-center gap-1 sm:w-auto sm:max-w-md sm:flex-1">
              <Button variant="outline" size="icon" data-ikon onClick={() => geser(-1)} aria-label={`${LABEL[tab]} sebelumnya`}>
                <ChevronLeft />
              </Button>
              <Pilih
                aria-label={`Pilih ${LABEL[tab]}`}
                className="w-auto min-w-0 flex-1"
                placeholder="Pilih"
                nilai={String(aktif.id)}
                onUbah={(v) => v && setPilihan((p) => ({ ...p, [tab]: Number(v) }))}
                opsi={daftar.map((x) => ({
                  value: String(x.id),
                  label: x.nama,
                  grup: "tingkat" in x ? grupTingkat(x.tingkat) : undefined,
                  sub: `${bloks.filter((b) => b[KUNCI[tab]] === x.id && b.hari !== null).reduce((n, b) => n + b.durasi, 0)} JP`,
                }))}
              />
              <Button variant="outline" size="icon" data-ikon onClick={() => geser(1)} aria-label={`${LABEL[tab]} berikutnya`}>
                <ChevronRight />
              </Button>
            </div>
          )}
        </div>

        {blok && draf ? (
          <PanelBlok
            blok={blok}
            nama={nama(blok)}
            proses={proses}
            batal={() => setDipilih(null)}
            kunci={() => ubah({ aksi: "KUNCI", blokId: blok.id, terkunci: !blok.terkunci }, blok.terkunci ? "Kunci dibuka" : "Jadwal dikunci")}
            belah={() => ubah({ aksi: "BELAH", blokId: blok.id }, "Pertemuan dipecah. Bagian kedua ada di daftar belum terjadwal.")}
            lepas={() => ubah({ aksi: "LEPAS", blokId: blok.id }, "Jadwal dilepas ke daftar belum terjadwal")}
          />
        ) : (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            {draf && tab !== "sekolah" && <p>Klik atau seret mapel untuk memindahkannya.</p>}
            <p className="flex flex-wrap items-center gap-2">
              Prioritas mapel:
              {(Object.keys(LABEL_PRIORITAS) as Prioritas[]).map((p) => (
                <LencanaPrioritas key={p} nilai={p} />
              ))}
            </p>
          </div>
        )}

        {masalah.hari.length === 0 ? (
          <Kosong judul="Jam sekolah kosong" keterangan="Aktifkan hari sekolah di menu Jam Sekolah." />
        ) : tab === "sekolah" ? (
          <KisiSekolah masalah={masalah} bloks={bloks} hari={hariAktif} hariIni={hariIni} onHari={setHariPilihan} buka={(id) => lihat("kelas", id)} saring={saringSekolah} onSaring={setSaringSekolah} />
        ) : aktif ? (
          <KisiMingguan
            masalah={masalah}
            papan={papan}
            bloks={bloks.filter((b) => b[KUNCI[tab]] === aktif.id && b.hari !== null)}
            sudut={tab}
            sumberId={aktif.id}
            nama={nama}
            dipilih={draf && blok && !blok.terkunci ? blok : null}
            bentrok={new Set(data.bentrok.flatMap((b) => b.blokIds))}
            bisaUbah={draf && !proses}
            pilih={setDipilih}
            pindah={pindah}
            hariAktif={hariAktif}
            hariIni={hariIni}
            onHari={setHariPilihan}
          />
        ) : (
          <Kosong judul="Tidak ada jadwal di sini" />
        )}
      </section>

      {kelola && (
        <section className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-lg border bg-card p-4 text-sm">
            <h2 className="mb-2 text-base font-semibold">Mutu susunan</h2>
            <dl className="grid grid-cols-[1fr_auto] gap-y-1.5 tabular-nums">
              <dt>Jam kosong kelas di tengah hari</dt>
              <dd className="font-semibold">{r.jamKosongKelas} JP</dd>
              <dt>Jeda mengajar guru</dt>
              <dd className="font-semibold">{r.jedaGuru} JP</dd>
              <dt>Mapel yang muncul dua kali sehari di satu kelas</dt>
              <dd className="font-semibold">{r.mapelGandaSehari}</dd>
            </dl>
            {draf && (
              <div className="mt-4 border-t pt-4">
                <p className="text-muted-foreground">Kunci jadwal yang sudah pas, lalu susun ulang sisanya sebagai draf baru.</p>
                <Button asChild variant="outline" className="mt-3">
                  <Link href={`/jadwal/buat?dasar=${jadwal.id}`}>Susun ulang</Link>
                </Button>
              </div>
            )}
          </div>
          {data.riwayat.length > 0 && (
            <div className="rounded-lg border bg-card p-4 text-sm">
              <h2 className="mb-2 text-base font-semibold">Riwayat perubahan</h2>
              <ol className="max-h-48 space-y-2 overflow-y-auto">
                {data.riwayat.map((x) => (
                  <li key={x.id}>
                    {x.deskripsi}
                    <span className="block text-xs text-muted-foreground">
                      {x.oleh}, {new Date(x.createdAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>
      )}

      {unduh && <DialogUnduh jadwalId={jadwal.id} masalah={masalah} bloks={bloks} awal={{ jenis: tab, id: aktif?.id ?? null }} tutup={() => setUnduh(false)} />}
      {rekomendasi && blok && (
        <DialogSkenario
          judul={`${nama(blok).mapel} ${nama(blok).kelas} ke ${rekomendasi.tujuan}`}
          hasil={rekomendasi.hasil}
          masalah={masalah}
          sekarang={r}
          proses={proses}
          terapkan={terapkan}
          tutup={() => setRekomendasi(null)}
        />
      )}
      <Konfirmasi minta={konfirmasi} tutup={() => setKonfirmasi(null)} />
    </>
  );
}

const KUNCI = { kelas: "kelasId", guru: "guruId", lab: "labId" } as const;
const LABEL = { kelas: "kelas", guru: "guru", lab: "lab" } as const;

/** Angka ringkasan. Hanya angka yang perlu ditindaklanjuti yang ditonjolkan. */
function Angka({ label, nilai, perhatian }: { label: string; nilai: React.ReactNode; perhatian?: boolean }) {
  return (
    <div className={cn("rounded-lg border bg-card px-3 py-2", perhatian && "border-kapur-garis bg-kapur text-kapur-teks")}>
      <dt className={cn("flex items-center gap-1 text-xs", !perhatian && "text-muted-foreground")}>
        {perhatian && <AlertTriangle className="size-3.5 shrink-0" aria-hidden />}
        {label}
      </dt>
      <dd className="text-lg font-semibold tabular-nums">{nilai}</dd>
    </div>
  );
}

function Peringatan({ judul, isi, aksi }: { judul: string; isi: string[]; aksi?: React.ReactNode }) {
  return (
    <section role="alert" className="flex flex-wrap items-start gap-3 rounded-lg border border-kapur-garis bg-kapur p-4 text-sm text-kapur-teks">
      <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 basis-64">
        <h2 className="font-semibold">{judul}</h2>
        <ul className="mt-1 max-h-32 space-y-0.5 overflow-y-auto">
          {isi.slice(0, 20).map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ul>
        {isi.length > 20 && <p className="mt-1">dan {isi.length - 20} lainnya</p>}
      </div>
      {aksi}
    </section>
  );
}

function PanelBlok({
  blok,
  nama,
  proses,
  batal,
  kunci,
  belah,
  lepas,
}: {
  blok: Blok;
  nama: { mapel: string; kelas: string; guru: string; lab: string | null };
  proses: boolean;
  batal: () => void;
  kunci: () => void;
  belah: () => void;
  lepas: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md border border-primary bg-accent p-3 text-sm">
      <div className="min-w-52 flex-1" role="status">
        <p className="font-semibold">
          {nama.mapel} {nama.kelas}, {blok.durasi} JP
        </p>
        <p>
          {nama.guru}
          {nama.lab && `, ${nama.lab}`}. {labelPosisi(blok.hari, blok.mulai, blok.durasi)}
        </p>
        <p className="mt-1">
          {blok.terkunci
            ? "Terkunci. Buka kunci untuk memindahkan."
            : "Klik kotak tujuan. Hijau berarti bisa langsung dipindah. Kuning berarti jadwal lain perlu digeser, dan Anda akan mendapat rekomendasinya."}
          {!blok.terkunci && <span className="md:hidden"> Untuk hari lain, ganti hari di atas tabel.</span>}
        </p>
      </div>
      {blok.hari !== null && (
        <Button variant="outline" size="sm" disabled={proses} onClick={kunci}>
          {blok.terkunci ? <LockOpen /> : <Lock />} {blok.terkunci ? "Buka kunci" : "Kunci"}
        </Button>
      )}
      {!blok.terkunci && blok.durasi > 1 && (
        <Button variant="outline" size="sm" disabled={proses} onClick={belah}>
          <Scissors /> Pecah
        </Button>
      )}
      {!blok.terkunci && blok.hari !== null && (
        <Button variant="outline" size="sm" disabled={proses} onClick={lepas}>
          Lepas
        </Button>
      )}
      <Button variant="ghost" size="sm" onClick={batal}>
        <X /> Batal
      </Button>
    </div>
  );
}
