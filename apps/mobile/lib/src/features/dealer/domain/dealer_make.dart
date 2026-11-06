/// One make in a salon's live stock — the salon screen's brand chips
/// (web's `/avtosalonlar/{slug}/{make}` chips).
final class DealerMake {
  const DealerMake({required this.make, required this.count});

  final String make;
  final int count;
}
