import 'package:flutter/material.dart';

import '../utils/exceptions.dart';

/// Widget dung chung cho 3 trang thai bat buoc (AGENTS.md - App Client muc (7)):
/// dang tai / co du lieu / loi co nut "Thu lai".
class AsyncView<T> extends StatelessWidget {
  const AsyncView({
    super.key,
    required this.future,
    required this.builder,
    this.onThuLai,
  });

  final Future<T> future;
  final Widget Function(BuildContext context, T duLieu) builder;
  final VoidCallback? onThuLai;

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<T>(
      future: future,
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return const Center(child: CircularProgressIndicator());
        }
        if (snapshot.hasError) {
          return TrangThaiLoi(
            thongDiep: thongDiepLoi(snapshot.error!),
            onThuLai: onThuLai,
          );
        }
        final duLieu = snapshot.data;
        if (duLieu == null) {
          return TrangThaiLoi(
            thongDiep: 'Không có dữ liệu',
            onThuLai: onThuLai,
          );
        }
        return builder(context, duLieu);
      },
    );
  }
}

class TrangThaiLoi extends StatelessWidget {
  const TrangThaiLoi({super.key, required this.thongDiep, this.onThuLai});

  final String thongDiep;
  final VoidCallback? onThuLai;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.cloud_off, size: 56, color: Theme.of(context).colorScheme.error),
            const SizedBox(height: 12),
            Text(thongDiep, textAlign: TextAlign.center),
            if (onThuLai != null) ...[
              const SizedBox(height: 12),
              FilledButton.tonalIcon(
                onPressed: onThuLai,
                icon: const Icon(Icons.refresh),
                label: const Text('Thử lại'),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
