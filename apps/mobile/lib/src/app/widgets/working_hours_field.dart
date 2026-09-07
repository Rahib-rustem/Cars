import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';

/// Tap-to-pick "HH:MM - HH:MM" field — shared by the salon profile and
/// business application forms. Mobile-native equivalent of web's
/// `WorkingHoursPicker`, minus its day-range/"Hər gün" selection (this only
/// ever writes/reads a bare time range — a known, separately-tracked gap,
/// not attempted here).
class WorkingHoursField extends StatelessWidget {
  const WorkingHoursField({
    super.key,
    required this.value,
    required this.enabled,
    required this.onChanged,
  });

  final String value;
  final bool enabled;
  final ValueChanged<String> onChanged;

  static final _pattern = RegExp(r'^(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})$');

  @override
  Widget build(BuildContext context) {
    final match = _pattern.firstMatch(value.trim());
    final start = match?.group(1);
    final end = match?.group(2);
    return InkWell(
      onTap: enabled ? () => _pick(context) : null,
      child: InputDecorator(
        // Explicit, not left to InputDecorator's isEmpty/isFocused
        // defaults — with no real focus/text-entry cycle ever driving
        // them, the label rendered inline over the value instead of
        // floating clear of it, reading as clipped (2026-09-05,
        // istifadəçi: "iş saatı label tam görünmür").
        isEmpty: false,
        decoration: InputDecoration(
          labelText: context.l10n.salonWorkingHours,
          floatingLabelBehavior: FloatingLabelBehavior.always,
        ),
        child: Text(
          start != null && end != null
              ? '$start - $end'
              : context.l10n.salonWorkingHoursPlaceholder,
        ),
      ),
    );
  }

  Future<void> _pick(BuildContext context) async {
    final match = _pattern.firstMatch(value.trim());
    final startInitial = match != null
        ? _parseTime(match.group(1)!)
        : const TimeOfDay(hour: 9, minute: 0);
    final endInitial = match != null
        ? _parseTime(match.group(2)!)
        : const TimeOfDay(hour: 18, minute: 0);

    final start = await showTimePicker(
      context: context,
      initialTime: startInitial,
    );
    if (start == null || !context.mounted) return;
    final end = await showTimePicker(context: context, initialTime: endInitial);
    if (end == null) return;
    onChanged('${_format(start)} - ${_format(end)}');
  }

  TimeOfDay _parseTime(String value) {
    final parts = value.split(':');
    return TimeOfDay(hour: int.parse(parts[0]), minute: int.parse(parts[1]));
  }

  String _format(TimeOfDay time) =>
      '${time.hour.toString().padLeft(2, '0')}:${time.minute.toString().padLeft(2, '0')}';
}
