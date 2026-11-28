import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/don_hang_tom_tat.dart';
import '../state/auth_state.dart';
import '../utils/dinh_dang.dart';
import '../widgets/async_view.dart';

/// Danh sach don cua khach dang dang nhap (GET /api/khach/toi/lich-su-don).
class LichSuDonBody extends StatefulWidget {
  const LichSuDonBody({super.key});

  @override
  State<LichSuDonBody> createState() => _LichSuDonBodyState();
}

class _LichSuDonBodyState extends State<LichSuDonBody> {
  late Future<List<DonHangTomTat>> _future;

  @override
  void initState() {
    super.initState();
    // Chi gan Future mot lan trong initState, khong goi API trong build().
    _future = context.read<AuthState>().taiLichSuDon();
  }

  Future<void> _taiLai() async {
    final future = context.read<AuthState>().taiLichSuDon();
    setState(() => _future = future);
    try {
      await future;
    } catch (_) {
      // Loi hien thi qua AsyncView, o day chi can ket thuc hieu ung keo de tai lai.
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthState>();
    if (!auth.daDangNhap) {
      return const Center(child: Text('Vui lòng đăng nhập để xem đơn của bạn.'));
    }

    return RefreshIndicator(
      onRefresh: _taiLai,
      child: AsyncView<List<DonHangTomTat>>(
        future: _future,
        onThuLai: _taiLai,
        builder: (context, danhSach) {
          if (danhSach.isEmpty) {
            return ListView(
              children: const [
                SizedBox(height: 80),
                Icon(Icons.receipt_long, size: 64, color: Colors.grey),
                SizedBox(height: 12),
                Text('Bạn chưa có đơn nào', textAlign: TextAlign.center),
              ],
            );
          }
          return ListView.separated(
            itemCount: danhSach.length,
            separatorBuilder: (_, _) => const Divider(height: 1),
            itemBuilder: (context, index) {
              final don = danhSach[index];
              return ListTile(
                leading: const Icon(Icons.receipt),
                title: Text('Đơn ${don.maDon}'),
                subtitle: Text(
                  '${nhanTrangThaiDon(don.trangThai)}'
                  '${don.taoLuc == null ? '' : ' • ${dinhDangThoiGian(don.taoLuc)}'}',
                ),
                trailing: Text(
                  dinhDangTien(don.thanhTien),
                  style: Theme.of(context).textTheme.titleSmall,
                ),
              );
            },
          );
        },
      ),
    );
  }
}

class LichSuDonScreen extends StatelessWidget {
  const LichSuDonScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Lịch sử đơn')),
      body: const SafeArea(child: LichSuDonBody()),
    );
  }
}
