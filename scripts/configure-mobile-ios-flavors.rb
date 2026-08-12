#!/usr/bin/env ruby
# frozen_string_literal: true

require 'xcodeproj'

repo_dir = File.expand_path('..', __dir__)
project_path = File.join(repo_dir, 'apps/mobile/ios/Runner.xcodeproj')
project = Xcodeproj::Project.open(project_path)
runner = project.targets.find { |target| target.name == 'Runner' }
runner_tests = project.targets.find { |target| target.name == 'RunnerTests' }
abort 'Runner targets are missing' unless runner && runner_tests

flavors = {
  'dev' => ['az.avtoline.app.dev', 'Avtoline Dev'],
  'staging' => ['az.avtoline.app.staging', 'Avtoline Staging'],
  'production' => ['az.avtoline.app', 'Avtoline']
}.freeze
base_names = %w[Debug Release Profile].freeze

def clone_configuration(project, list, source, name)
  config = project.new(Xcodeproj::Project::Object::XCBuildConfiguration)
  config.name = name
  config.base_configuration_reference = source.base_configuration_reference
  config.build_settings = source.build_settings.dup
  list.build_configurations << config
  config
end

configuration_lists = [
  project.build_configuration_list,
  runner.build_configuration_list,
  runner_tests.build_configuration_list
]

configuration_lists.each do |list|
  base_names.each do |base_name|
    source = list.build_configurations.find { |config| config.name == base_name }
    abort "Missing base configuration #{base_name}" unless source

    flavors.each_key do |flavor|
      name = "#{base_name}-#{flavor}"
      clone_configuration(project, list, source, name) unless
        list.build_configurations.any? { |config| config.name == name }
    end
  end
end

project.build_configurations.each do |config|
  config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '15.0'
end

runner.build_configurations.each do |config|
  config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '15.0'
  flavor = config.name.split('-').last
  if flavors.key?(flavor)
    bundle_id, app_name = flavors.fetch(flavor)
  else
    bundle_id, app_name = flavors.fetch('production')
  end

  config.build_settings['PRODUCT_BUNDLE_IDENTIFIER'] = bundle_id
  config.build_settings['PRODUCT_NAME'] = '$(TARGET_NAME)'
  config.build_settings['APP_DISPLAY_NAME'] = app_name
  config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '15.0'
end

runner_tests.build_configurations.each do |config|
  config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '15.0'
  flavor = config.name.split('-').last
  bundle_id, = flavors.fetch(flavors.key?(flavor) ? flavor : 'production')
  config.build_settings['PRODUCT_BUNDLE_IDENTIFIER'] = "#{bundle_id}.RunnerTests"
  config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '15.0'
end

project.save

flavors.each_key do |flavor|
  scheme = Xcodeproj::XCScheme.new
  scheme.configure_with_targets(runner, runner_tests)
  scheme.test_action.build_configuration = "Debug-#{flavor}"
  scheme.launch_action.build_configuration = "Debug-#{flavor}"
  scheme.analyze_action.build_configuration = "Debug-#{flavor}"
  scheme.profile_action.build_configuration = "Profile-#{flavor}"
  scheme.archive_action.build_configuration = "Release-#{flavor}"
  scheme.save_as(project_path, flavor, true)
end

puts "Configured iOS flavors: #{flavors.keys.join(', ')}"
