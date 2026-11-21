const { trongGiaoDich } = require('../db');
const AppError = require('../utils/AppError');
const { tinhTien } = require('../services/pricingService');
const { kiemTraChiNhanh } = require('../middleware/auth');

const PHUONG_THUC_TT = ['TIEN_MAT', 'CHUYEN_KHOAN'];

function soNguyenDuong(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function tomTatDon(don) {
  return {
    id: don.id,
    ma_don: don.ma_don,
    trang_thai: don.trang_thai,
    tong_tien_hang: don.tong_tien_hang,
    tien_giam: don.tien_giam,
    thanh_tien: don.thanh_tien,
  };
}

/**
 * POST /api/don-hang (dang nhap tuy chon)
 * Toan bo viec tinh tien va kiem tra nam trong mot transaction.
 */
async function taoDon(req, res) {
  const body = req.body || {};
  const banId = soNguyenDuong(body.ban_id);
  const dsMon = Array.isArray(body.mon) ? body.mon : body.items;
  const phuongThucTt = body.phuong_thuc_tt || 'TIEN_MAT';

  if (!banId) throw new AppError(400, 'VALIDATION', 'ban_id khong hop le');
  if (!Array.isArray(dsMon) || dsMon.length === 0) {
    throw new AppError(400, 'VALIDATION', 'Don hang phai co it nhat 1 mon');
  }
  if (!PHUONG_THUC_TT.includes(phuongThucTt)) {
    throw new AppError(400, 'VALIDATION', 'phuong_thuc_tt khong hop le');
  }

  const ketQua = await trongGiaoDich(async (client) => {
    const banR = await client.query(
      'SELECT id, chi_nhanh_id, dang_dung FROM ban WHERE id = $1 FOR UPDATE',
      [banId]
    );
    if (banR.rows.length === 0) {
      throw new AppError(404, 'NOT_FOUND', 'Ban khong ton tai');
    }
    const ban = banR.rows[0];
    if (!ban.dang_dung) {
      throw new AppError(400, 'BAN_KHONG_HOP_LE', 'Ban dang khong su dung');
    }

    const cnR = await client.query(
      'SELECT id, dang_hoat_dong FROM chi_nhanh WHERE id = $1',
      [ban.chi_nhanh_id]
    );
    if (cnR.rows.length === 0) {
      throw new AppError(404, 'NOT_FOUND', 'Chi nhanh khong ton tai');
    }
    if (!cnR.rows[0].dang_hoat_dong) {
      throw new AppError(409, 'CHI_NHANH_TAM_NGHI', 'Chi nhanh dang tam nghi');
    }

    // Chong tao trung khi client mat mang va thu lai.
    if (body.ma_client) {
      const cu = await client.query('SELECT * FROM don_hang WHERE ma_client = $1', [body.ma_client]);
      if (cu.rows.length > 0) return { don: cu.rows[0], moi: false };
    }

    const caR = await client.query(
      `SELECT id FROM ca_lam
        WHERE chi_nhanh_id = $1 AND trang_thai = 'DANG_MO'
        FOR UPDATE`,
      [ban.chi_nhanh_id]
    );
    if (caR.rows.length === 0) {
      throw new AppError(409, 'CHUA_MO_CA', 'Chi nhanh chua mo ca');
    }
    const caLamId = caR.rows[0].id;

    const ketQuaTinh = await tinhTien(client, ban.chi_nhanh_id, dsMon, body.ma_giam_gia);

    if (ketQuaTinh.maGiamGia) {
      const upd = await client.query(
        `UPDATE ma_giam_gia
            SET da_dung = da_dung + 1
          WHERE id = $1
            AND dang_bat
            AND now() BETWEEN tu_luc AND den_luc
            AND da_dung < so_luot_toi_da
          RETURNING id`,
        [ketQuaTinh.maGiamGia.id]
      );
      if (upd.rowCount === 0) {
        throw new AppError(400, 'MA_HET_LUOT', 'Ma giam gia da het luot');
      }
    }

    const khachId =
      req.nguoiDung && req.nguoiDung.vai_tro === 'KHACH' ? req.nguoiDung.id : null;
    const ghiChu =
      typeof body.ghi_chu === 'string' && body.ghi_chu.trim() ? body.ghi_chu.trim() : null;

    const donR = await client.query(
      `INSERT INTO don_hang
         (chi_nhanh_id, ban_id, khach_id, ca_lam_id, ma_giam_gia_id, trang_thai,
          tong_tien_hang, tien_giam, thanh_tien, phuong_thuc_tt, ghi_chu, ma_client)
       VALUES ($1, $2, $3, $4, $5, 'CHO_PHA', $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        ban.chi_nhanh_id,
        banId,
        khachId,
        caLamId,
        ketQuaTinh.maGiamGia ? ketQuaTinh.maGiamGia.id : null,
        ketQuaTinh.tongTienHang,
        ketQuaTinh.tienGiam,
        ketQuaTinh.thanhTien,
        phuongThucTt,
        ghiChu,
        body.ma_client || null,
      ]
    );
    const don = donR.rows[0];

    for (const ct of ketQuaTinh.chiTiet) {
      const ctR = await client.query(
        `INSERT INTO chi_tiet_don
           (don_hang_id, mon_id, ten_mon, don_gia, phu_thu, so_luong, thanh_tien, ghi_chu)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id`,
        [
          don.id,
          ct.mon_id,
          ct.ten_mon,
          ct.don_gia,
          ct.phu_thu,
          ct.so_luong,
          ct.thanh_tien,
          ct.ghi_chu,
        ]
      );
      const chiTietId = ctR.rows[0].id;

      for (const tc of ct.tuy_chon) {
        await client.query(
          `INSERT INTO chi_tiet_don_tuy_chon
             (chi_tiet_don_id, tuy_chon_id, ten_snapshot, phu_thu_snapshot)
           VALUES ($1, $2, $3, $4)`,
          [chiTietId, tc.id, tc.ten, tc.phu_thu]
        );
      }
      for (const tp of ct.topping) {
        await client.query(
          `INSERT INTO chi_tiet_don_tuy_chon
             (chi_tiet_don_id, topping_id, ten_snapshot, phu_thu_snapshot)
           VALUES ($1, $2, $3, $4)`,
          [chiTietId, tp.id, tp.ten, tp.gia]
        );
      }
    }

    await client.query(
      `INSERT INTO don_hang_log (don_hang_id, tu_trang_thai, den_trang_thai, nguoi_dung_id)
       VALUES ($1, NULL, 'CHO_PHA', $2)`,
      [don.id, khachId]
    );

    return { don, moi: true };
  });

  res.status(ketQua.moi ? 201 : 200).json(tomTatDon(ketQua.don));
}

/**
 * PATCH /api/don-hang/:id/trang-thai
 */
async function doiTrangThai(req, res) {
  const donId = soNguyenDuong(req.params.id);
  const { trang_thai: trangThai, ly_do_huy: lyDoHuy } = req.body || {};

  if (!donId) throw new AppError(400, 'VALIDATION', 'id don hang khong hop le');
  if (!['DANG_PHA', 'HOAN_TAT', 'HUY'].includes(trangThai)) {
    throw new AppError(400, 'VALIDATION', 'trang_thai khong hop le');
  }

  const donSau = await trongGiaoDich(async (client) => {
    const r = await client.query('SELECT * FROM don_hang WHERE id = $1 FOR UPDATE', [donId]);
    if (r.rows.length === 0) {
      throw new AppError(404, 'NOT_FOUND', 'Khong tim thay don hang');
    }
    const don = r.rows[0];
    const vaiTro = req.nguoiDung.vai_tro;
    const laNhanVien = vaiTro === 'QUAN_LY' || vaiTro === 'CHU_CHUOI';

    if (vaiTro === 'KHACH') {
      if (Number(don.khach_id) !== Number(req.nguoiDung.id)) {
        throw new AppError(403, 'FORBIDDEN', 'Khong duoc thao tac tren don cua nguoi khac');
      }
      if (trangThai !== 'HUY' || don.trang_thai !== 'CHO_PHA') {
        throw new AppError(400, 'TRANSITION_KHONG_HOP_LE', 'Khach chi duoc huy don dang cho pha');
      }
    } else if (laNhanVien) {
      if (vaiTro === 'QUAN_LY') kiemTraChiNhanh(req, don.chi_nhanh_id);
      if (don.trang_thai === 'HOAN_TAT' || don.trang_thai === 'HUY') {
        throw new AppError(409, 'DON_DA_KET_THUC', 'Don hang da ket thuc');
      }
      const chuyenHopLe = {
        CHO_PHA: ['DANG_PHA', 'HUY'],
        DANG_PHA: ['HOAN_TAT', 'HUY'],
      };
      if (!(chuyenHopLe[don.trang_thai] || []).includes(trangThai)) {
        throw new AppError(400, 'TRANSITION_KHONG_HOP_LE', 'Chuyen trang thai khong hop le');
      }
    } else {
      throw new AppError(403, 'FORBIDDEN', 'Khong du quyen');
    }

    if (trangThai === 'HUY' && !(typeof lyDoHuy === 'string' && lyDoHuy.trim())) {
      throw new AppError(400, 'VALIDATION', 'Phai co ly_do_huy khi huy don');
    }

    const upd = await client.query(
      `UPDATE don_hang
          SET trang_thai = $1,
              hoan_tat_luc = CASE WHEN $1 = 'HOAN_TAT' THEN now() ELSE hoan_tat_luc END,
              huy_luc = CASE WHEN $1 = 'HUY' THEN now() ELSE huy_luc END,
              ly_do_huy = CASE WHEN $1 = 'HUY' THEN $2 ELSE ly_do_huy END
        WHERE id = $3 AND trang_thai = $4
        RETURNING *`,
      [trangThai, trangThai === 'HUY' ? lyDoHuy.trim() : null, donId, don.trang_thai]
    );
    if (upd.rowCount === 0) {
      throw new AppError(409, 'DON_DA_KET_THUC', 'Don hang vua duoc cap nhat boi nguoi khac');
    }
    const donMoi = upd.rows[0];

    if (trangThai === 'HOAN_TAT' && donMoi.khach_id) {
      const diem = Math.floor(Number(donMoi.thanh_tien) / 10000);
      // lich_su_diem.thay_doi <> 0, nen chi ghi khi thuc su co diem.
      if (diem > 0) {
        await client.query(
          'UPDATE nguoi_dung SET diem_tich_luy = diem_tich_luy + $1 WHERE id = $2',
          [diem, donMoi.khach_id]
        );
        await client.query(
          `INSERT INTO lich_su_diem (khach_id, don_hang_id, thay_doi, ly_do)
           VALUES ($1, $2, $3, $4)`,
          [donMoi.khach_id, donMoi.id, diem, 'Hoan tat don']
        );
      }
    }

    await client.query(
      `INSERT INTO don_hang_log (don_hang_id, tu_trang_thai, den_trang_thai, nguoi_dung_id, ghi_chu)
       VALUES ($1, $2, $3, $4, $5)`,
      [donMoi.id, don.trang_thai, trangThai, req.nguoiDung.id, trangThai === 'HUY' ? lyDoHuy.trim() : null]
    );

    return donMoi;
  });

  res.json(tomTatDon(donSau));
}

module.exports = { taoDon, doiTrangThai };
