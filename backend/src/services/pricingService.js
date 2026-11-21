const AppError = require('../utils/AppError');

/**
 * Lam tron tien giam xuong boi so 1.000d (AGENTS.md 7.2).
 */
function lamTronNghin(soTien) {
  return Math.floor(Number(soTien) / 1000) * 1000;
}

function soNguyenDuong(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/**
 * Tinh tien mot don hang. Dung chung cho tam-tinh, kiem-tra ma va tao don.
 * Moi gia deu doc tu DB; field gia client gui len bi bo qua.
 *
 * @param {import('pg').PoolClient} client
 * @param {number} chiNhanhId
 * @param {Array} dsMon [{mon_id, so_luong, tuy_chon_id:[], topping_id:[], ghi_chu?}]
 * @param {string|null} maGiamGia
 */
async function tinhTien(client, chiNhanhId, dsMon, maGiamGia) {
  if (!Array.isArray(dsMon) || dsMon.length === 0) {
    throw new AppError(400, 'VALIDATION', 'Don hang phai co it nhat 1 mon');
  }

  let tongTienHang = 0;
  const chiTiet = [];

  for (const dong of dsMon) {
    const monId = soNguyenDuong(dong.mon_id);
    const soLuong = soNguyenDuong(dong.so_luong);

    if (!monId) throw new AppError(400, 'VALIDATION', 'mon_id khong hop le');
    if (!soLuong || soLuong > 99) {
      throw new AppError(400, 'SO_LUONG_KHONG_HOP_LE', 'So luong phai la so nguyen 1..99');
    }

    const monR = await client.query(
      `SELECT m.id, m.ten, m.dang_ban, mcn.gia_co_ban, mcn.het_hang
         FROM mon m
         LEFT JOIN mon_chi_nhanh mcn ON mcn.mon_id = m.id AND mcn.chi_nhanh_id = $2
        WHERE m.id = $1`,
      [monId, chiNhanhId]
    );
    if (monR.rows.length === 0 || !monR.rows[0].dang_ban) {
      throw new AppError(400, 'MON_KHONG_BAN', 'Mon khong con ban');
    }
    const mon = monR.rows[0];
    if (mon.gia_co_ban === null) {
      throw new AppError(400, 'MON_KHONG_BAN_TAI_CN', 'Chi nhanh khong ban mon nay');
    }
    if (mon.het_hang) {
      throw new AppError(400, 'MON_HET_HANG', 'Mon da het hang');
    }

    const tcGoc = Array.isArray(dong.tuy_chon_id) ? dong.tuy_chon_id : [];
    const topGoc = Array.isArray(dong.topping_id) ? dong.topping_id : [];
    const tcIds = tcGoc.map(Number);
    const topIds = topGoc.map(Number);

    if (tcIds.some((id) => !Number.isInteger(id)) || new Set(tcIds).size !== tcIds.length) {
      throw new AppError(400, 'TUY_CHON_KHONG_HOP_LE', 'Tuy chon khong hop le hoac bi trung');
    }
    if (topIds.some((id) => !Number.isInteger(id)) || new Set(topIds).size !== topIds.length) {
      throw new AppError(400, 'TOPPING_KHONG_HOP_LE', 'Topping khong hop le hoac bi trung');
    }

    const nhomR = await client.query(
      `SELECT nt.id, nt.ten, nt.bat_buoc, nt.chon_nhieu
         FROM mon_tuy_chon mtc
         JOIN nhom_tuy_chon nt ON nt.id = mtc.nhom_tuy_chon_id
        WHERE mtc.mon_id = $1`,
      [monId]
    );
    const nhomTheoId = new Map(nhomR.rows.map((row) => [row.id, row]));

    let tcRows = [];
    if (tcIds.length > 0) {
      const r = await client.query(
        `SELECT id, nhom_tuy_chon_id, ten, phu_thu, dang_dung
           FROM tuy_chon
          WHERE id = ANY($1::bigint[])`,
        [tcIds]
      );
      if (r.rows.length !== tcIds.length) {
        throw new AppError(400, 'TUY_CHON_KHONG_HOP_LE', 'Tuy chon khong ton tai');
      }
      for (const tc of r.rows) {
        if (!tc.dang_dung) {
          throw new AppError(400, 'TUY_CHON_KHONG_HOP_LE', 'Tuy chon da ngung dung');
        }
        if (!nhomTheoId.has(tc.nhom_tuy_chon_id)) {
          throw new AppError(400, 'TUY_CHON_KHONG_HOP_LE', 'Tuy chon khong thuoc mon nay');
        }
      }
      tcRows = r.rows;
    }

    const demTheoNhom = new Map();
    for (const tc of tcRows) {
      const nhomId = tc.nhom_tuy_chon_id;
      demTheoNhom.set(nhomId, (demTheoNhom.get(nhomId) || 0) + 1);
    }
    for (const nhom of nhomR.rows) {
      const soChon = demTheoNhom.get(nhom.id) || 0;
      if (nhom.bat_buoc && soChon !== 1) {
        throw new AppError(400, 'TUY_CHON_KHONG_HOP_LE', `Nhom "${nhom.ten}" phai chon dung 1`);
      }
      if (!nhom.chon_nhieu && soChon > 1) {
        throw new AppError(400, 'TUY_CHON_KHONG_HOP_LE', `Nhom "${nhom.ten}" chi duoc chon 1`);
      }
    }

    let topRows = [];
    if (topIds.length > 0) {
      const r = await client.query(
        `SELECT t.id, t.ten, t.gia, t.dang_dung
           FROM topping t
           JOIN mon_topping mt ON mt.topping_id = t.id
          WHERE t.id = ANY($1::bigint[]) AND mt.mon_id = $2`,
        [topIds, monId]
      );
      if (r.rows.length !== topIds.length) {
        throw new AppError(400, 'TOPPING_KHONG_HOP_LE', 'Topping khong ton tai hoac khong thuoc mon');
      }
      if (r.rows.some((tp) => !tp.dang_dung)) {
        throw new AppError(400, 'TOPPING_KHONG_HOP_LE', 'Topping da ngung dung');
      }
      topRows = r.rows;
    }

    const phuThu =
      tcRows.reduce((tong, tc) => tong + Number(tc.phu_thu), 0) +
      topRows.reduce((tong, tp) => tong + Number(tp.gia), 0);
    const donGia = Number(mon.gia_co_ban);
    const thanhTienDong = (donGia + phuThu) * soLuong;

    tongTienHang += thanhTienDong;
    chiTiet.push({
      mon_id: monId,
      ten_mon: mon.ten,
      don_gia: donGia,
      phu_thu: phuThu,
      so_luong: soLuong,
      thanh_tien: thanhTienDong,
      ghi_chu: typeof dong.ghi_chu === 'string' && dong.ghi_chu.trim() ? dong.ghi_chu.trim() : null,
      tuy_chon: tcRows.map((tc) => ({
        id: tc.id,
        ten: tc.ten,
        phu_thu: Number(tc.phu_thu),
      })),
      topping: topRows.map((tp) => ({
        id: tp.id,
        ten: tp.ten,
        gia: Number(tp.gia),
      })),
    });
  }

  let tienGiam = 0;
  let maGiamGiaRow = null;

  if (maGiamGia !== undefined && maGiamGia !== null && maGiamGia !== '') {
    const r = await client.query('SELECT * FROM ma_giam_gia WHERE ma = $1', [String(maGiamGia).trim()]);
    if (r.rows.length === 0) {
      throw new AppError(400, 'MA_KHONG_TON_TAI', 'Ma giam gia khong ton tai');
    }
    const ma = r.rows[0];

    if (!ma.dang_bat) throw new AppError(400, 'MA_TAT', 'Ma giam gia da tat');
    const now = new Date();
    if (now < new Date(ma.tu_luc) || now > new Date(ma.den_luc)) {
      throw new AppError(400, 'MA_HET_HAN', 'Ma giam gia da het han');
    }
    if (Number(ma.da_dung) >= Number(ma.so_luot_toi_da)) {
      throw new AppError(400, 'MA_HET_LUOT', 'Ma giam gia da het luot');
    }
    if (ma.chi_nhanh_id !== null && Number(ma.chi_nhanh_id) !== Number(chiNhanhId)) {
      throw new AppError(400, 'MA_KHONG_AP_DUNG', 'Ma giam gia khong ap dung cho chi nhanh nay');
    }
    if (tongTienHang < Number(ma.don_toi_thieu)) {
      throw new AppError(400, 'CHUA_DU_DIEU_KIEN', 'Don hang chua dat gia tri toi thieu');
    }

    let giamTho;
    if (ma.loai_giam === 'PHAN_TRAM') {
      giamTho = Math.floor((tongTienHang * Number(ma.gia_tri)) / 100);
      if (ma.giam_toi_da !== null) {
        giamTho = Math.min(giamTho, Number(ma.giam_toi_da));
      }
    } else {
      giamTho = Number(ma.gia_tri);
    }

    tienGiam = Math.min(tongTienHang, lamTronNghin(giamTho));
    maGiamGiaRow = ma;
  }

  return {
    tongTienHang,
    tienGiam,
    thanhTien: tongTienHang - tienGiam,
    maGiamGia: maGiamGiaRow,
    chiTiet,
  };
}

module.exports = { tinhTien, lamTronNghin };
