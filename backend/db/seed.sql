-- seed.sql - du lieu mau
INSERT INTO chi_nhanh (ten, dia_chi, quan, sdt) VALUES
 ('CN1 - Hoan Kiem','12 Hang Bong','Hoan Kiem','0901234567'),
 ('CN2 - Cau Giay','34 Xuan Thuy','Cau Giay','0902345678'),
 ('CN3 - Dong Da','56 Nguyen Chi Thanh','Dong Da','0903456789');

INSERT INTO nhom_mon (ten, thu_tu) VALUES ('Ca phe',1),('Tra sua',2),('Da xay',3);

INSERT INTO mon (nhom_mon_id, ten, mo_ta) VALUES
 (1,'Ca phe den','Ca phe den da'),(1,'Ca phe sua','Ca phe sua da'),
 (2,'Tra sua tran chau','Tra sua truyen thong'),(2,'Tra sua matcha','Matcha latte'),
 (3,'Da xay cookies','Da xay cookies');

INSERT INTO mon_chi_nhanh (mon_id, chi_nhanh_id, gia_co_ban) VALUES
 (1,1,25000),(1,2,27000),(1,3,26000),
 (2,1,30000),(2,2,32000),(2,3,31000),
 (3,1,35000),(3,2,37000),(3,3,36000),
 (4,1,40000),(4,2,42000),(4,3,41000),
 (5,1,45000),(5,2,47000),(5,3,46000);

INSERT INTO nguoi_dung (ho_ten, sdt, mat_khau_hash, vai_tro, chi_nhanh_id) VALUES
 ('Chu chuoi','0911111111','$2b$10$placeholder','CHU_CHUOI',NULL),
 ('Quan ly 1','0922222222','$2b$10$placeholder','QUAN_LY',1),
 ('Khach 1','0933333333','$2b$10$placeholder','KHACH',NULL);

INSERT INTO ban (chi_nhanh_id, ten_ban) VALUES (1,'B1'),(1,'B2'),(2,'B1'),(3,'B1');
