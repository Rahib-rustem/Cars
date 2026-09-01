final class VehicleOption {
  const VehicleOption({required this.id, required this.name, this.logoUrl});

  final String id;
  final String name;
  final String? logoUrl;

  @override
  bool operator ==(Object other) =>
      other is VehicleOption &&
      other.id == id &&
      other.name == name &&
      other.logoUrl == logoUrl;

  @override
  int get hashCode => Object.hash(id, name, logoUrl);
}
